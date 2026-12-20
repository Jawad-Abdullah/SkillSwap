// Load app branding so the UI stays in sync with the server config.
async function applyBranding() {
  const response = await fetch('/api/branding');

  if (!response.ok) {
    throw new Error('Could not load app branding.');
  }

  const branding = await response.json();
  document.title = `${branding.appName} — ${branding.tagline}`;

  const firstWord = branding.appName.match(/^[A-Z]?[a-z]+/)?.[0] || branding.appName;
  const secondWord = branding.appName.slice(firstWord.length);

  document.querySelectorAll('[data-brand-first]').forEach((element) => {
    element.textContent = firstWord;
  });

  document.querySelectorAll('[data-brand-second]').forEach((element) => {
    element.textContent = secondWord;
  });

  document.querySelectorAll('[data-app-name]').forEach((element) => {
    element.textContent = branding.appName;
  });

  const description = document.querySelector('meta[name="description"]');
  if (description) {
    description.content = description.content
      .replaceAll('SkillSwap', branding.appName)
      .replaceAll('Trade skills, not money.', branding.tagline);
  }

  document.querySelectorAll('[data-tagline]').forEach((element) => {
    element.textContent = branding.tagline;
  });

  document.querySelectorAll('[data-year]').forEach((element) => {
    element.textContent = new Date().getFullYear();
  });
}

applyBranding().catch((error) => {
  console.error(error);
});
