// Remember the theme choice and provide small, non-blocking notifications.
const storedTheme = localStorage.getItem('skillswap-theme');
const preferredTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
const initialTheme = storedTheme === 'dark' || storedTheme === 'light' ? storedTheme : preferredTheme;

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('skillswap-theme', theme);

  document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
    const isDark = theme === 'dark';
    button.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    button.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    const icon = button.querySelector('[data-theme-icon]');
    if (icon) {
      icon.textContent = isDark ? '☀' : '☾';
    }
  });
}

setTheme(initialTheme);

document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
  button.addEventListener('click', () => {
    const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
  });
});

function getToastRegion() {
  let region = document.querySelector('[data-toast-region]');
  if (!region) {
    region = document.createElement('div');
    region.className = 'toast-region';
    region.dataset.toastRegion = '';
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-atomic', 'false');
    document.body.append(region);
  }
  return region;
}

window.showToast = function showToast(message, type) {
  if (!message) {
    return;
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type || 'info'}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
  toast.textContent = message;
  getToastRegion().append(toast);

  window.setTimeout(() => {
    toast.classList.add('toast-leaving');
    toast.addEventListener('transitionend', () => toast.remove(), { once: true });
    window.setTimeout(() => toast.remove(), 350);
  }, 3600);
};
