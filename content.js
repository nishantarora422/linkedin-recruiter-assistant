(function () {
  let panelInstance = null;
  let triggerBtnInstance = null;

  // Wait for DOM to be ready
  function init() {
    createFloatingButton();
  }

  function createFloatingButton() {
    if (document.getElementById('lra-trigger-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'lra-trigger-btn';
    btn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
      </svg>
      Draft Recruiter DM
    `;
    btn.addEventListener('click', togglePanel);
    document.body.appendChild(btn);
    triggerBtnInstance = btn;
  }

  function extractProfileDetails() {
    // LinkedIn profile selector fallbacks
    const nameEl = document.querySelector('h1.inline.t-24.v-align-middle') || 
                   document.querySelector('h1') || 
                   document.querySelector('.text-heading-xlarge');
    
    const headlineEl = document.querySelector('.text-body-medium.break-words') || 
                       document.querySelector('.pv-text-details__left-panel div');

    const locationEl = document.querySelector('.text-body-small.inline.t-black--light.break-words') ||
                       document.querySelector('.pv-text-details__left-panel span.text-body-small');

    const aboutSection = document.getElementById('about');
    let aboutText = '';
    if (aboutSection) {
      const parent = aboutSection.closest('section');
      if (parent) {
        aboutText = parent.innerText.replace(/^About\n?/i, '').trim();
      }
    }

    // Attempt to extract current company
    const currentExperience = document.querySelector('#experience ~ .pvs-list__outer-container li');
    let currentCompany = '';
    if (currentExperience) {
      const text = currentExperience.innerText;
      const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
      if (lines.length > 1) {
        currentCompany = lines[1] || '';
      }
    }

    const name = nameEl ? nameEl.innerText.trim() : 'Recruiter';
    // Clean up name (e.g. remove emojis, pronouns in parens)
    const cleanFirstName = name.split(' ')[0].replace(/[^a-zA-Z]/g, '') || 'there';
    const headline = headlineEl ? headlineEl.innerText.trim() : '';

    return {
      fullName: name,
      firstName: cleanFirstName,
      headline: headline,
      currentCompany: currentCompany,
      aboutText: aboutText.slice(0, 300) // Keep short for prompt token limits
    };
  }

  function togglePanel() {
    if (panelInstance) {
      panelInstance.remove();
      panelInstance = null;
      return;
    }

    const profile = extractProfileDetails();

    const panel = document.createElement('div');
    panel.id = 'lra-panel';
    panel.innerHTML = `
      <div class="lra-header">
        <h3>⚡ Recruiter Message Generator</h3>
        <button class="lra-close-btn" id="lra-close">&times;</button>
      </div>
      <div class="lra-body">
        <div class="lra-meta-box">
          <div class="lra-meta-item"><span class="lra-meta-label">Name:</span> ${profile.fullName}</div>
          <div class="lra-meta-item"><span class="lra-meta-label">Role:</span> ${profile.headline || 'Not detected'}</div>
        </div>

        <div class="lra-controls">
          <select id="lra-tone">
            <option value="direct">Direct & Metric-driven (<75 words)</option>
            <option value="warm">Warm & Conversational</option>
            <option value="inmail">InMail / Connection Request Note (300 chars)</option>
          </select>
        </div>

        <button class="lra-btn-primary" id="lra-generate-btn">
          ✨ Generate Tailored Message
        </button>

        <div class="lra-result-area">
          <div class="lra-result-label">Personalized Outreach:</div>
          <textarea class="lra-result-text" id="lra-result" placeholder="Click 'Generate Tailored Message' above..."></textarea>
        </div>

        <div class="lra-actions">
          <button class="lra-btn-secondary" id="lra-copy-btn">📋 Copy Message</button>
          <button class="lra-btn-secondary" id="lra-paste-btn">💬 Paste to LinkedIn Chat</button>
        </div>
        <div class="lra-toast" id="lra-toast"></div>
      </div>
    `;

    document.body.appendChild(panel);
    panelInstance = panel;

    // Attach listeners
    panel.querySelector('#lra-close').addEventListener('click', () => {
      panel.remove();
      panelInstance = null;
    });

    panel.querySelector('#lra-generate-btn').addEventListener('click', () => handleGenerate(profile));
    panel.querySelector('#lra-copy-btn').addEventListener('click', handleCopy);
    panel.querySelector('#lra-paste-btn').addEventListener('click', handlePasteToChat);
  }

  async function handleGenerate(profile) {
    const tone = document.getElementById('lra-tone').value;
    const resultBox = document.getElementById('lra-result');
    const genBtn = document.getElementById('lra-generate-btn');
    const toast = document.getElementById('lra-toast');

    toast.innerText = '';
    genBtn.disabled = true;
    genBtn.innerText = 'Generating...';
    resultBox.value = 'Analyzing recruiter background and tailoring message...';

    chrome.storage.local.get(
      ['provider', 'apiKey', 'targetRole', 'resumeSummary', 'portfolioLink'],
      async (settings) => {
        if (!settings.apiKey || !settings.resumeSummary) {
          resultBox.value = '⚠️ Please open the extension popup and configure your API Key and Resume details first!';
          genBtn.disabled = false;
          genBtn.innerText = '✨ Generate Tailored Message';
          return;
        }

        try {
          const message = await generateOutreachMessage({
            profile,
            tone,
            settings
          });
          resultBox.value = message;
        } catch (err) {
          console.error(err);
          resultBox.value = `❌ Error: ${err.message || 'Failed to generate message.'}`;
        } finally {
          genBtn.disabled = false;
          genBtn.innerText = '✨ Generate Tailored Message';
        }
      }
    );
  }

  async function generateOutreachMessage({ profile, tone, settings }) {
    const systemPrompt = `You are an elite career strategist helping a candidate message a LinkedIn recruiter.
Goal: Produce a concise, highly relevant, and natural-sounding message that gets responses.

Recruiter Name: ${profile.firstName}
Recruiter Headline: ${profile.headline}
Recruiter Company/Context: ${profile.currentCompany || 'their company'}

Candidate Target Role: ${settings.targetRole || 'Software Engineering / Tech Roles'}
Candidate Resume / Key Wins: ${settings.resumeSummary}
Candidate Portfolio / Link: ${settings.portfolioLink || ''}

Guidelines:
1. Tone: ${tone === 'inmail' ? 'Connection Request Note (STRICTLY under 280 characters total including greeting).' : tone === 'warm' ? 'Warm, conversational, and direct (<80 words).' : 'Direct, high-impact, metric-driven (<75 words).'}
2. DO NOT use generic buzzwords ("I hope this message finds you well", "I was thrilled to come across your profile").
3. Immediately hook the recruiter with:
   - Mentioning their team/hiring focus if relevant.
   - 1 standout technical win or metric from the resume that matches their domain.
4. If a portfolio/resume link is provided, mention it softly.
5. End with a low-pressure call-to-action (e.g. "Open to sending my resume over if your team is exploring candidates?").
6. Output ONLY the message text. No meta-commentary, markdown ticks, or subject lines unless inmail.`;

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
        })
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `OpenAI returned status ${res.status}`);
      }
      const data = await res.json();
      return data.choices[0].message.content.trim();
    } else {
      // Default to Google Gemini (e.g., gemini-1.5-flash / gemini-2.0-flash)
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${settings.apiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: systemPrompt }] }],
          generationConfig: { temperature: 0.7 }
        })
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `Gemini returned status ${res.status}`);
      }
      const data = await res.json();
      return data.candidates[0].content.parts[0].text.trim();
    }
  }

  function handleCopy() {
    const resultBox = document.getElementById('lra-result');
    const toast = document.getElementById('lra-toast');
    if (!resultBox.value) return;

    navigator.clipboard.writeText(resultBox.value);
    toast.innerText = '✓ Copied to clipboard!';
    setTimeout(() => { toast.innerText = ''; }, 2000);
  }

  function handlePasteToChat() {
    const resultBox = document.getElementById('lra-result');
    const toast = document.getElementById('lra-toast');
    if (!resultBox.value) return;

    // Look for active LinkedIn messaging compose area
    const chatInput = document.querySelector('.msg-form__contenteditable[contenteditable="true"]') ||
                      document.querySelector('div[role="textbox"][contenteditable="true"]');

    if (chatInput) {
      chatInput.focus();
      document.execCommand('insertText', false, resultBox.value);
      toast.innerText = '✓ Inserted directly into LinkedIn message box!';
    } else {
      navigator.clipboard.writeText(resultBox.value);
      toast.innerText = '⚠️ Chat box not open! Copied to clipboard instead. Open DM and paste (Ctrl+V).';
    }
    setTimeout(() => { toast.innerText = ''; }, 3500);
  }

  // Initialize script
  init();
})();
