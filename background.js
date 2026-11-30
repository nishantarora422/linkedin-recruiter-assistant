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
  const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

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
      // 1. First dynamically fetch the available models for this specific API key
      let targetModel = null;
      try {
        const listRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${settings.apiKey}`, {
          signal: controller.signal
        });
        if (listRes.ok) {
          const listData = await listRes.json();
          const models = (listData.models || []).filter(m => 
            m.supportedGenerationMethods && m.supportedGenerationMethods.includes('generateContent')
          );
          
          // Find the best flash model available for this key
          const preferred = models.find(m => m.name.includes('flash') && !m.name.includes('vision'));
          if (preferred) {
            targetModel = preferred.name.replace(/^models\//, '');
          } else if (models.length > 0) {
            targetModel = models[0].name.replace(/^models\//, '');
          }
        }
      } catch (listErr) {
        console.warn('Could not query ListModels, falling back to defaults:', listErr);
      }

      // Candidate models list with dynamic targetModel at the front
      const candidates = [
        targetModel,
        'gemini-2.0-flash-exp',
        'gemini-2.0-flash',
        'gemini-1.5-flash-latest',
        'gemini-1.5-pro'
      ].filter(Boolean);

      let lastError = null;
      for (const model of candidates) {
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
            const msg = errorData.error?.message || `HTTP ${res.status}`;
            lastError = new Error(`${model}: ${msg}`);
            continue; // try next candidate
          }
        } catch (err) {
          if (err.name === 'AbortError') throw new Error('Request timed out after 30s.');
          lastError = err;
        }
      }

      throw lastError || new Error('Could not find a supported Gemini model for this API key.');
    }
  } finally {
    clearTimeout(timeoutId);
  }
}
