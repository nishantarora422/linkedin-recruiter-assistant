chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'GENERATE_AI') {
    handleAIGeneration(request.payload)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true; // Keep message channel open for async response
  }
});

async function handleAIGeneration({ systemPrompt, settings }) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 35000);

  try {
    if (settings.provider === 'openai') {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${settings.apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: 'You are an expert outreach assistant.' },
            { role: 'user', content: systemPrompt }
          ],
          temperature: 0.7
        }),
        signal: controller.signal
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `OpenAI returned HTTP ${res.status}`);
      }
      const data = await res.json();
      return data.choices[0].message.content.trim();
    } else {
      // 1. Fetch available models with details
      let listUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${settings.apiKey}`;
      let listRes = await fetch(listUrl, { signal: controller.signal });
      
      let models = [];
      if (listRes.ok) {
        const listData = await listRes.json();
        models = (listData.models || [])
          .filter(m => m.supportedGenerationMethods && m.supportedGenerationMethods.includes('generateContent'))
          .map(m => m.name.replace(/^models\//, ''));
      } else {
        const errJson = await listRes.json().catch(() => ({}));
        throw new Error(`Google API Key check failed (${listRes.status}): ${errJson.error?.message || 'Invalid API key or unauthorized'}`);
      }

      if (models.length === 0) {
        throw new Error('No models supporting generateContent found for your Gemini API key.');
      }

      // Sort models: prioritize flash models, then any text generation model
      models.sort((a, b) => {
        const aFlash = a.includes('flash');
        const bFlash = b.includes('flash');
        if (aFlash && !bFlash) return -1;
        if (!aFlash && bFlash) return 1;
        return 0;
      });

      let lastError = null;
      for (const model of models) {
        try {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${settings.apiKey}`;
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: systemPrompt }] }],
              generationConfig: { temperature: 0.7 }
            }),
            signal: controller.signal
          });

          if (res.ok) {
            const data = await res.json();
            if (data.candidates && data.candidates[0]?.content?.parts?.[0]?.text) {
              return data.candidates[0].content.parts[0].text.trim();
            }
          } else {
            const errorData = await res.json().catch(() => ({}));
            lastError = new Error(`${model}: ${errorData.error?.message || res.status}`);
            continue;
          }
        } catch (err) {
          if (err.name === 'AbortError') throw new Error('Request timed out.');
          lastError = err;
        }
      }

      throw lastError || new Error('All available models failed to generate content.');
    }
  } finally {
    clearTimeout(timeoutId);
  }
}
