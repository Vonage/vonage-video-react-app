(function applyTheme() {
  try {
    var stored = window.localStorage.getItem('themeMode');
    var isDark =
      stored === 'dark' ||
      (stored !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    var root = document.documentElement;

    if (isDark) {
      root.classList.add('vera-dark-mode', 'dark');
    }
    root.style.colorScheme = isDark ? 'dark' : 'light';
  } catch (error) {
    console.warn('Could not apply the theme before the app starts', error);
  }
})();
