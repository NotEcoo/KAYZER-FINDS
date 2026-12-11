/* ==========================================================================
   Animations : ouverture, apparitions au scroll, titres, chiffres,
   fondu des photos, parallaxe du hero et boutons « aimantés »
   ========================================================================== */

(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const introDelay = root.classList.contains('intro-on') ? 900 : 0;

  // Écran d'ouverture : retiré après l'animation, montré une seule fois par session
  if (root.classList.contains('intro-on')) {
    try { sessionStorage.setItem('kf-intro', '1'); } catch (e) { /* ignoré */ }
    document.getElementById('intro').addEventListener('animationend', event => {
      if (event.animationName !== 'curtain') return;
      // intro-played garde le même décalage pour ne pas faire sauter les animations du hero
      root.classList.replace('intro-on', 'intro-played');
    });
  }

  // Fondu des photos dès qu'elles sont chargées (load/error ne remontent pas : phase de capture)
  const markLoaded = img => img.classList.add('is-loaded');
  const markBroken = img => {
    if (img.closest('.card__pic')) {
      img.outerHTML = '<span class="card__missing">Photo indisponible</span>';
    } else {
      img.style.visibility = 'hidden';
    }
  };

  document.querySelectorAll('img').forEach(img => {
    if (img.complete && img.naturalWidth) markLoaded(img);
  });
  document.addEventListener('load', event => {
    if (event.target.tagName === 'IMG') markLoaded(event.target);
  }, true);
  document.addEventListener('error', event => {
    if (event.target.tagName === 'IMG') markBroken(event.target);
  }, true);

  // Titres de section découpés en mots pour les faire monter un par un
  document.querySelectorAll('.split').forEach(title => {
    const words = title.textContent.trim().split(/ +/);
    title.setAttribute('aria-label', title.textContent.trim());
    title.innerHTML = words
      .map((word, i) => `<span class="word" aria-hidden="true"><span style="--w:${i}">${word.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])}</span></span>`)
      .join(' ');
  });

  // Apparition des sections au scroll
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal, .reveal-group').forEach(el => revealObserver.observe(el));

  // Chiffres du hero qui montent jusqu'à leur valeur
  if (!reduceMotion) {
    const format = new Intl.NumberFormat('fr-FR');
    document.querySelectorAll('.stats dd').forEach(el => {
      const target = parseInt(el.textContent.replace(/\D/g, ''), 10);
      if (!target) return;
      const suffix = el.textContent.trim().endsWith('+') ? '+' : '';
      const duration = 1400;
      el.textContent = `0${suffix}`;
      setTimeout(() => {
        const start = performance.now();
        const step = now => {
          const t = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - t, 3);
          el.textContent = format.format(Math.round(target * eased)) + suffix;
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, introDelay + 450);
    });
  }

  if (reduceMotion || !finePointer) return;

  // Boutons principaux légèrement attirés par la souris
  document.querySelectorAll('.hero__ctas .btn, .cta .btn, .section__head .btn, .feature .btn').forEach(button => {
    button.addEventListener('pointermove', event => {
      const box = button.getBoundingClientRect();
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);
      button.style.setProperty('--mx', `${dx * 0.2}px`);
      button.style.setProperty('--my', `${dy * 0.3}px`);
    });
    button.addEventListener('pointerleave', () => {
      button.style.setProperty('--mx', '0px');
      button.style.setProperty('--my', '0px');
    });
  });

  // Parallaxe légère des photos du hero (ordinateur uniquement)
  if (!window.matchMedia('(min-width: 861px)').matches) return;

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
