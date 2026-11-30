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
  const timeoutId = setTimeout(() => controller.abort(), 25000); // 25s timeout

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
      // Google Gemini - try primary and fallback models
      const modelsToTry = [
        'gemini-2.0-flash',
        'gemini-1.5-flash',
        'gemini-2.5-flash'
      ];

      let lastError = null;
      for (const model of modelsToTry) {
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
            // If it's 404 (not found) or 400 (unsupported), try next model in loop
            if (res.status === 404 || msg.includes('not found') || msg.includes('not supported') || msg.includes('no longer available')) {
              continue;
            } else {
              throw lastError;
            }
          }
        } catch (err) {
          if (err.name === 'AbortError') throw new Error('Request timed out after 25s.');
          lastError = err;
        }
      }
      throw lastError || new Error('Failed to generate with available Gemini models.');
    }
  } finally {
    clearTimeout(timeoutId);
  }
}
