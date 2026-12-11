/* ==========================================================================
   Animations : apparition au scroll, fondu des photos, parallaxe du hero
   ========================================================================== */

(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  // Fondu des photos dès qu'elles sont chargées (load/error ne remontent pas : phase de capture)
  const markLoaded = img => img.classList.add('is-loaded');
  const markBroken = img => {
    if (img.closest('.card__pic')) {
      img.outerHTML = '<span class="card__missing">Photo indisponible</span>';
    } else {
      img.style.visibility = 'hidden';
    }
  };

  // Les photos déjà traitées avant le chargement de ce script
  document.querySelectorAll('img').forEach(img => {
    if (img.complete && img.naturalWidth) markLoaded(img);
  });

  document.addEventListener('load', event => {
    if (event.target.tagName === 'IMG') markLoaded(event.target);
  }, true);
  document.addEventListener('error', event => {
    if (event.target.tagName === 'IMG') markBroken(event.target);
  }, true);

  // Apparition des sections au scroll
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.reveal, .reveal-group').forEach(el => revealObserver.observe(el));

  // Parallaxe légère des photos du hero (ordinateur uniquement)
  if (reduceMotion || !window.matchMedia('(hover: hover) and (min-width: 861px)').matches) return;

  const mosaic = document.getElementById('mosaic');
  const photos = [...mosaic.querySelectorAll('img')];
  const speeds = [0.5, 1, 0.7, 0.9, 0.6, 1.1];
  let ticking = false;

  function applyParallax() {
    const rect = mosaic.getBoundingClientRect();
    if (rect.bottom > 0 && rect.top < innerHeight) {
      const progress = Math.min(Math.max(-rect.top / rect.height, 0), 1);
      photos.forEach((img, i) => {
        img.style.setProperty('--parallax', `${-6 + progress * 10 * speeds[i % speeds.length]}%`);
      });
    }
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(applyParallax);
  }, { passive: true });
})();
