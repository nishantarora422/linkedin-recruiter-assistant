document.addEventListener('DOMContentLoaded', async () => {
  const providerEl = document.getElementById('provider');
  const apiKeyEl = document.getElementById('apiKey');
  const targetRoleEl = document.getElementById('targetRole');
  const resumeSummaryEl = document.getElementById('resumeSummary');
  const portfolioLinkEl = document.getElementById('portfolioLink');
  const saveBtn = document.getElementById('saveBtn');
  const statusEl = document.getElementById('status');

  // Load existing settings
  chrome.storage.local.get(
    ['provider', 'apiKey', 'targetRole', 'resumeSummary', 'portfolioLink'],
    (res) => {
      if (res.provider) providerEl.value = res.provider;
      if (res.apiKey) apiKeyEl.value = res.apiKey;
      if (res.targetRole) targetRoleEl.value = res.targetRole;
      if (res.resumeSummary) resumeSummaryEl.value = res.resumeSummary;
      if (res.portfolioLink) portfolioLinkEl.value = res.portfolioLink;
    }
  );

  saveBtn.addEventListener('click', () => {
    const provider = providerEl.value;
    const apiKey = apiKeyEl.value.trim();
    const targetRole = targetRoleEl.value.trim();
    const resumeSummary = resumeSummaryEl.value.trim();
    const portfolioLink = portfolioLinkEl.value.trim();

    if (!apiKey) {
      statusEl.style.color = '#dc2626';
      statusEl.innerText = 'Please provide an API key.';
      return;
    }

    if (!resumeSummary) {
      statusEl.style.color = '#dc2626';
      statusEl.innerText = 'Please provide your resume summary.';
      return;
    }

    chrome.storage.local.set(
      { provider, apiKey, targetRole, resumeSummary, portfolioLink },
      () => {
        statusEl.style.color = '#16a34a';
        statusEl.innerText = '✓ Settings saved successfully!';
        setTimeout(() => {
          statusEl.innerText = '';
        }, 2500);
      }
    );
  });
});
