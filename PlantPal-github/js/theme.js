/* Светлая, тёмная или как в системе. */
PP.theme = (function () {
  const root = document.documentElement;
  const host = root.getAttribute('data-theme');        // тема, заданная окружением
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => { const a = root.getAttribute('data-theme'); return a ? a === 'dark' : system.matches; };
  function apply(mode) {
    const value = mode === 'auto' ? host : mode;
    if (value) root.setAttribute('data-theme', value); else root.removeAttribute('data-theme');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark() ? '#13211a' : '#f4f8e9');
  }
  return { apply, isDark, onSystemChange: (f) => system.addEventListener('change', f) };
})();
