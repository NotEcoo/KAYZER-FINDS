/* ==========================================================================
   Interactions : en-tête, menu mobile, copie du code, retour en haut
   ========================================================================== */

(() => {
  const header = document.getElementById('head');
  const toTop = document.getElementById('toTop');
  const burger = document.getElementById('burger');
  const sheet = document.getElementById('sheet');
  const copyButton = document.getElementById('copyCode');
  const progress = document.getElementById('progress');
  const INVITE_CODE = 'FJ9whE';

  // En-tête et bouton « haut de page » selon le scroll
  let ticking = false;
  function onScroll() {
    const scrollable = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${scrollable > 0 ? scrollY / scrollable : 0})`;
    header.classList.toggle('is-scrolled', scrollY > 40);
    toTop.classList.toggle('is-visible', scrollY > 1200);
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(onScroll);
  }, { passive: true });
  onScroll();

  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // Menu mobile
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  }
  burger.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  sheet.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') setMenu(false); });
  window.matchMedia('(min-width: 861px)').addEventListener('change', event => { if (event.matches) setMenu(false); });

  // Copie du code d'invitation
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(INVITE_CODE);
    } catch {
      const field = document.createElement('textarea');
      field.value = INVITE_CODE;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.append(field);
      field.select();
      document.execCommand('copy');
      field.remove();
    }
    copyButton.textContent = 'Copié';
    copyButton.classList.add('is-done');
    setTimeout(() => {
      copyButton.textContent = 'Copier';
      copyButton.classList.remove('is-done');
    }, 1800);
  }
  copyButton.addEventListener('click', copyCode);
})();
