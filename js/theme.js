/* ==========================================================================
   Mode clair / sombre — le choix est gardé dans le navigateur du visiteur
   ========================================================================== */

(() => {
  const root = document.documentElement;
  const toggle = document.getElementById('themeToggle');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function apply(theme) {
    root.dataset.theme = theme;
    themeColor.setAttribute('content', theme === 'dark' ? '#0d0d0c' : '#ffffff');
    toggle.setAttribute('aria-label', theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre');
  }

  function save(theme) {
    try { localStorage.setItem('kf-theme', theme); } catch (e) { /* stockage bloqué : le thème reste pour cette visite */ }
  }

  apply(root.dataset.theme || 'light');

  toggle.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    save(next);

    if (!document.startViewTransition || reduceMotion.matches) {
      apply(next);
      return;
    }

    // Le nouveau thème s'ouvre en cercle depuis le bouton
    const box = toggle.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    document.startViewTransition(() => apply(next)).ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 600, easing: 'cubic-bezier(.2, .7, .2, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    });
  });

  // Sans choix enregistré, on suit le réglage de l'appareil
  systemDark.addEventListener('change', event => {
    let saved = null;
    try { saved = localStorage.getItem('kf-theme'); } catch (e) { /* ignoré */ }
    if (!saved) apply(event.matches ? 'dark' : 'light');
  });
})();
