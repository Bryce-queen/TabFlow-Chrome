// popup-theme.js — TabFlow Theme Management

// ── Theme Management ──
const THEME_KEY = 'tabflow_theme';

function getStoredTheme() {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value || 'auto';
  } catch (e) {
    return 'auto';
  }
}

function setStoredTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (e) {}
}

function getSystemPrefersDark() {
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

async function applyTheme(theme) {
  const body = document.body;
  body.classList.remove('theme-light', 'theme-dark');

  let useLight = false;
  if (theme === 'light') {
    useLight = true;
  } else if (theme === 'dark') {
    useLight = false;
  } else {
    useLight = !getSystemPrefersDark();
  }

  if (useLight) {
    body.classList.add('theme-light');
  } else {
    body.classList.add('theme-dark');
  }

  // Update toggle button icon
  const toggleBtn = document.getElementById('btn-theme');
  if (toggleBtn) {
    toggleBtn.textContent = useLight ? '☀️' : '🌙';
    const titleKey = useLight ? 'switch_to_dark' : 'switch_to_light';
    toggleBtn.title = await t(titleKey);
  }

  // Update settings select
  const themeSelect = document.getElementById('theme-select');
  if (themeSelect) themeSelect.value = theme;
}

function toggleTheme() {
  const current = getStoredTheme();
  let newTheme;
  const systemDark = getSystemPrefersDark();

  if (current === 'auto') {
    // If auto, flip to the opposite of current system setting
    newTheme = systemDark ? 'light' : 'dark';
  } else if (current === 'dark') {
    newTheme = 'light';
  } else {
    newTheme = 'dark';
  }

  setStoredTheme(newTheme);
  applyTheme(newTheme);
}

// ── Listen for system theme changes in auto mode ──
if (window.matchMedia) {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (getStoredTheme() === 'auto') {
      applyTheme('auto');
    }
  });
}
