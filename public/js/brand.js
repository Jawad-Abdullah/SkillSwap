// Load app branding so the UI stays in sync with the server config.
async function applyBranding() {
  const response = await fetch('/api/branding');

  if (!response.ok) {
    throw new Error('Could not load app branding.');
  }

  const branding = await response.json();
  document.title = `${branding.appName} — ${branding.tagline}`;

  document.querySelectorAll('[data-app-name]').forEach((element) => {
    element.textContent = branding.appName;
  });

  document.querySelectorAll('[data-tagline]').forEach((element) => {
    element.textContent = branding.tagline;
  });
}

applyBranding().catch((error) => {
  console.error(error);
});
