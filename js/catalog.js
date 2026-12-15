/* ==========================================================================
   Catalogue : hero, catégories, filtres et liste des articles
   Les données viennent de js/data.js (window.KAYZER_ITEMS)
   ========================================================================== */

(() => {
  const CATEGORIES = [
    ['chaussures', 'Chaussures'],
    ['sweats', 'Sweats & hoodies'],
    ['hauts', 'T-shirts & hauts'],
    ['vestes', 'Vestes & doudounes'],
    ['bas', 'Pantalons & shorts'],
    ['accessoires', 'Sacs & accessoires'],
    ['bijoux', 'Bijoux, montres & parfums']
  ];
  const categoryLabel = Object.fromEntries(CATEGORIES);

  // Les catégories retirées du site (enfants, tech) restent dans les données mais ne sont plus affichées
  const items = (window.KAYZER_ITEMS || []).filter(item => categoryLabel[item.c]);

  // Prix comparable en euros (les articles de l'Excel sont en $)
  const USD_TO_EUR = 0.9;
  const euroPrice = item => item.e ?? (item.u != null ? item.u * USD_TO_EUR : null);

  // Prix médian par type d'article : sert à repérer les bons plans
  const median = values => {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = sorted.length >> 1;
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  };
  const pricesByType = {};
  items.forEach(item => {
    const price = euroPrice(item);
    if (price != null) (pricesByType[item.s] ||= []).push(price);
  });
  const medianByType = Object.fromEntries(Object.entries(pricesByType).map(([type, prices]) => [type, median(prices)]));

  const RESALE_BRANDS = new Set([
    'Nike', 'Jordan', 'Adidas', 'New Balance', 'Asics', 'UGG', 'Timberland',
    'Ralph Lauren', 'Lacoste', 'Stone Island', 'Moncler', 'Canada Goose', 'The North Face', "Arc'teryx",
    'Fear of God Essentials', 'Corteiz', 'Trapstar', 'Stüssy', 'Supreme', 'Palace', 'Bape', 'Carhartt',
    'Hellstar', 'Sp5der', 'Denim Tears', 'Represent', 'Chrome Hearts'
  ]);
  const STREET_BRANDS = new Set(['Corteiz', 'Trapstar', 'Stüssy', 'Hellstar', 'Sp5der', 'Denim Tears', 'Represent', 'Gallery Dept', 'Broken Planet']);
  const OUTDOOR_BRANDS = new Set(["Arc'teryx", 'The North Face', 'Salomon', 'Canada Goose', 'Patagonia']);
  const RUNNING_BRANDS = new Set(['Asics', 'New Balance', 'Hoka', 'Salomon', 'On']);
  const RUNNING_MODELS = /\b(gel|9060|1906r?|2002r?|530|990|vomero|pegasus|zoom|cloud\w*|xt-?6|ultraboost|adizero|air max|tn|shox|p-6000|vapormax|running)\b/i;

  // Sélections transversales : un article peut être dans plusieurs
  const COLLECTIONS = {
    'old-money': {
      label: 'Old money',
      test: item => item.o === 1
    },
    'bons-plans': {
      label: 'Bons plans revente',
      blurb: 'Marques qui se revendent bien, à un prix nettement sous la moyenne de leur type.',
      // Au moins 40 % moins cher que le prix médian des articles du même type
      test: item => {
        const price = euroPrice(item);
        return RESALE_BRANDS.has(item.b) && price != null && Boolean(item.i) && price <= medianByType[item.s] * 0.6;
      }
    },
    running: {
      label: 'Running',
      blurb: 'Air Max, TN, New Balance 9060 et 1906, Asics Gel, Hoka : les runnings du moment.',
      test: item => item.c === 'chaussures'
        ? RUNNING_BRANDS.has(item.b) || RUNNING_MODELS.test(item.n)
        : /\brunning\b/i.test(item.n)
    },
    streetwear: {
      label: 'Streetwear du moment',
      blurb: 'Corteiz, Trapstar, Hellstar, Sp5der, Denim Tears, Stüssy…',
      test: item => STREET_BRANDS.has(item.b) || /\b(corteiz|crtz|trapstar|syna)\b/i.test(item.n)
    },
    outdoor: {
      label: 'Outdoor & gorpcore',
      blurb: "Arc'teryx, The North Face, Canada Goose, Salomon : technique et très demandé.",
      test: item => OUTDOOR_BRANDS.has(item.b) || /arc.?teryx|north face|salomon|patagonia/i.test(item.n)
    }
  };
  const PICKS = ['bons-plans', 'running', 'streetwear', 'outdoor'];
  const collectionEntries = Object.entries(COLLECTIONS).map(([id, c]) => [id, c.label]);
  const OLD_MONEY_PICKS = ['Polos', 'Pulls & mailles', 'Mocassins', 'Vestes'];
  const HERO_PICKS = [
    ['chaussures', 'Nike'],
    ['vestes', 'Moncler'],
    ['sweats', 'Chrome Hearts'],
    ['accessoires', 'Louis Vuitton'],
    ['sweats', 'Fear of God Essentials'],
    ['bijoux', 'Rolex']
  ];
  const BATCH_SIZE = 36;
  const TICKER_BRANDS = 18;

  const filterLabel = { ...categoryLabel, ...Object.fromEntries(Object.entries(COLLECTIONS).map(([id, c]) => [id, c.label])) };
  const numberFr = new Intl.NumberFormat('fr-FR');
  const $ = id => document.getElementById(id);

  const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  const normalize = text => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  const imageTag = (item, extra = 'loading="lazy"') => item.i
    ? `<img src="${escapeHtml(item.i)}" alt="${escapeHtml(item.n)}" ${extra} decoding="async" referrerpolicy="no-referrer">`
    : '';

  const euroFr = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });

  // Les articles du fichier Excel ont un prix en $ (et ¥), ceux de la liste Boonbuy en €
  const priceHtml = item => {
    if (item.e != null) return euroFr.format(item.e);
    if (item.u == null) return '';
    const yuan = item.y != null ? `<span>¥${numberFr.format(item.y)}</span>` : '';
    return `$${item.u.toFixed(2)}${yuan}`;
  };

  const countBy = (list, key) => list.reduce((acc, item) => {
    if (item[key]) acc[item[key]] = (acc[item[key]] || 0) + 1;
    return acc;
  }, {});

  items.forEach((item, index) => {
    item.index = index;
    item.sets = Object.keys(COLLECTIONS).filter(id => COLLECTIONS[id].test(item));
    item.searchKey = normalize([item.n, item.b, item.s, categoryLabel[item.c], ...item.sets.map(id => COLLECTIONS[id].label)].join(' '));
  });

  /* Hero, chiffres, marques, catégories --------------------------------- */

  const brandCounts = countBy(items, 'b');

  $('statItems').textContent = numberFr.format(items.length);
  $('statBrands').textContent = `${Object.keys(brandCounts).length}+`;
  $('statCats').textContent = CATEGORIES.length;
  $('year').textContent = new Date().getFullYear();

  $('mosaic').innerHTML = HERO_PICKS
    .map(([cat, brand]) => items.find(item => item.c === cat && item.b === brand && item.i))
    .filter(Boolean)
    .map(item => `
      <a class="mosaic__item" href="${escapeHtml(item.l)}" target="_blank" rel="noopener">
        ${imageTag(item, 'fetchpriority="high"')}
        <span class="mosaic__label">${escapeHtml(item.b)}</span>
      </a>`)
    .join('');

  const topBrands = Object.entries(brandCounts).sort((a, b) => b[1] - a[1]).slice(0, TICKER_BRANDS);
  const tickerHtml = topBrands
    .map(([brand, count]) => `<button class="ticker__item" type="button" data-brand="${escapeHtml(brand)}">${escapeHtml(brand)}<small>${count}</small></button>`)
    .join('');
  // Deux copies pour une boucle sans à-coup ; la seconde est cachée aux lecteurs d'écran
  $('ticker').innerHTML = tickerHtml + `<div aria-hidden="true" style="display:contents">${tickerHtml.replaceAll('<button', '<button tabindex="-1"')}</div>`;

  $('tiles').classList.add('reveal-group');
  $('tiles').innerHTML = CATEGORIES.map(([id, label]) => {
    const inCategory = items.filter(item => item.c === id);
    const cover = inCategory.find(item => item.i);
    return `
      <button class="tile" type="button" data-cat="${id}">
        <span>
          <span class="tile__name">${escapeHtml(label)}</span>
          <span class="tile__count">${numberFr.format(inCategory.length)} articles</span>
        </span>
        ${cover ? imageTag(cover) : ''}
      </button>`;
  }).join('') + `
      <button class="tile tile--all" type="button" data-cat="">
        <span>
          <span class="tile__name">Tout le catalogue</span>
          <span class="tile__count">${numberFr.format(items.length)} articles</span>
        </span>
        <span class="tile__arrow" aria-hidden="true">→</span>
      </button>`;

  $('picks').classList.add('reveal-group');
  $('picks').innerHTML = PICKS.map(id => {
    const inSet = items.filter(item => item.sets.includes(id));
    const cover = inSet.find(item => item.i && item.c === 'chaussures') || inSet.find(item => item.i);
    return `
      <button class="pick" type="button" data-cat="${id}">
        ${cover ? imageTag(cover) : ''}
        <span class="pick__body">
          <span class="pick__count">${numberFr.format(inSet.length)} articles</span>
          <span class="pick__name">${escapeHtml(COLLECTIONS[id].label)}</span>
          <span class="pick__blurb">${escapeHtml(COLLECTIONS[id].blurb)}</span>
        </span>
      </button>`;
  }).join('');

  const oldMoney = items.filter(COLLECTIONS['old-money'].test);
  const oldMoneyThumbs = OLD_MONEY_PICKS
    .map(sub => oldMoney.find(item => item.s === sub && item.i))
    .filter(Boolean);
  $('feature').innerHTML = `
    <div class="feature__copy">
      <span class="feature__kicker">Sélection de style</span>
      <h3>Old money</h3>
      <p>Maille, polos, vestes et mocassins : le chic classique, sans gros logo. ${oldMoney.length} pièces choisies dans tout le catalogue.</p>
      <button class="btn btn--light" type="button" data-cat="old-money">Voir la sélection <span class="btn__arrow" aria-hidden="true">→</span></button>
    </div>
    <div class="feature__thumbs">
      ${oldMoneyThumbs.map(item => `<a href="${escapeHtml(item.l)}" target="_blank" rel="noopener">${imageTag(item)}<span>${escapeHtml(item.s)}</span></a>`).join('')}
    </div>`;

  $('footCats').innerHTML = [...collectionEntries, ...CATEGORIES]
    .map(([id, label]) => `<li><a href="#${id}">${escapeHtml(label)}</a></li>`)
    .join('');

  /* Filtres et liste ----------------------------------------------------- */

  const state = { cat: '', sub: '', brand: '', query: '', sort: '' };
  const grid = $('grid');
  let results = [];
  let shown = 0;

  $('tabs').innerHTML = [['', 'Tout'], ...collectionEntries, ...CATEGORIES]
    .map(([id, label]) => `<button class="tab" type="button" role="tab" data-cat="${id}">${escapeHtml(label)}</button>`)
    .join('') + '<span class="tabs__ind" aria-hidden="true"></span>';

  // Le trait sous l'onglet actif glisse d'un onglet à l'autre
  function moveIndicator() {
    const active = $('tabs').querySelector('.tab.is-active');
    const indicator = $('tabs').querySelector('.tabs__ind');
    if (!active || !indicator) return;
    indicator.style.width = `${active.offsetWidth - 24}px`;
    indicator.style.transform = `translateX(${active.offsetLeft + 12}px)`;
  }
  window.addEventListener('resize', moveIndicator);
  document.fonts?.ready.then(moveIndicator);

  const arrowIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';

  function cardHtml(item, position = 0) {
    let tag = '';
    if (item.k > 1) tag = `<span class="card__tag">${item.k}+ coloris</span>`;
    else if (item.v) tag = '<span class="card__tag">Variante</span>';

    return `
      <a class="card" style="--i:${position}" href="${escapeHtml(item.l)}" target="_blank" rel="noopener" aria-label="${escapeHtml(item.n)}, voir sur BBDBuy">
        <div class="card__pic">
          ${imageTag(item) || '<span class="card__missing">Photo indisponible</span>'}
          ${tag}
          <span class="card__go">${arrowIcon}</span>
        </div>
        <div class="card__info">
          <span class="card__brand">${escapeHtml(item.b || item.s)}</span>
          <span class="card__name">${escapeHtml(item.n)}</span>
          <span class="card__price">${priceHtml(item)}</span>
        </div>
      </a>`;
  }

  const matchesCategory = item => {
    if (!state.cat) return true;
    return COLLECTIONS[state.cat] ? item.sets.includes(state.cat) : item.c === state.cat;
  };
  const matchesSub = item => !state.sub || item.s === state.sub;

  function renderMore() {
    if (shown >= results.length) return;
    grid.insertAdjacentHTML('beforeend', results.slice(shown, shown + BATCH_SIZE).map((item, i) => cardHtml(item, i)).join(''));
    shown = Math.min(shown + BATCH_SIZE, results.length);
    $('more').hidden = shown >= results.length;
  }

  function renderSubs() {
    const counts = countBy(items.filter(matchesCategory), 's');
    const subs = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    if (!state.cat || subs.length < 2) {
      $('subs').innerHTML = '';
      return;
    }
    const chip = (sub, label, count) => `
      <button class="chip${state.sub === sub ? ' is-active' : ''}" type="button" data-sub="${escapeHtml(sub)}">
        ${escapeHtml(label)}${count ? `<small>${count}</small>` : ''}
      </button>`;
    $('subs').innerHTML = chip('', 'Tous les types') + subs.map(([sub, count]) => chip(sub, sub, count)).join('');
  }

  function renderBrandOptions() {
    const counts = countBy(items.filter(item => matchesCategory(item) && matchesSub(item)), 'b');
    if (state.brand && !counts[state.brand]) state.brand = '';
    const options = Object.entries(counts).sort((a, b) => a[0].localeCompare(b[0], 'fr'));
    $('brand').innerHTML = '<option value="">Toutes marques</option>' + options
      .map(([brand, count]) => `<option value="${escapeHtml(brand)}"${brand === state.brand ? ' selected' : ''}>${escapeHtml(brand)} (${count})</option>`)
      .join('');
  }

  function update() {
    const words = normalize(state.query).split(/\s+/).filter(Boolean);
    results = items.filter(item =>
      matchesCategory(item) && matchesSub(item)
      && (!state.brand || item.b === state.brand)
      && words.every(word => item.searchKey.includes(word)));

    // Les articles sans prix restent à la fin, quel que soit le tri.
    // $ et € sont comparés tels quels : l'ordre reste juste à quelques pour cent près.
    const price = item => item.u ?? item.e ?? null;
    if (state.sort) {
      const direction = state.sort === 'asc' ? 1 : -1;
      results.sort((a, b) => {
        if (price(a) === null || price(b) === null) return (price(a) === null) - (price(b) === null);
        return (price(a) - price(b)) * direction || a.index - b.index;
      });
    }

    grid.innerHTML = '';
    shown = 0;
    $('count').textContent = `${numberFr.format(results.length)} article${results.length > 1 ? 's' : ''}`;
    $('reset').hidden = !(state.cat || state.sub || state.brand || state.query || state.sort);

    if (!results.length) {
      grid.innerHTML = '<p class="empty"><strong>Aucun article trouvé</strong>Essaie un autre mot ou efface les filtres.</p>';
      $('more').hidden = true;
      return;
    }
    renderMore();
  }

  function setCategory(cat, { scroll = false, updateHash = true } = {}) {
    state.cat = cat;
    state.sub = '';

    document.querySelectorAll('.tab').forEach(tab => {
      const active = tab.dataset.cat === cat;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', active);
      if (!active) return;
      const box = tab.parentElement.getBoundingClientRect();
      const rect = tab.getBoundingClientRect();
      if (rect.left < box.left || rect.right > box.right) {
        tab.parentElement.scrollTo({ left: tab.offsetLeft - 16, behavior: 'smooth' });
      }
    });

    moveIndicator();
    if (updateHash) history.replaceState(null, '', cat ? `#${cat}` : location.pathname + location.search);
    renderSubs();
    renderBrandOptions();
    update();
    if (scroll) $('catalogue').scrollIntoView({ behavior: 'smooth' });
  }

  function setBrand(brand) {
    state.query = '';
    $('q').value = '';
    setCategory('', { updateHash: true });
    state.brand = brand;
    renderBrandOptions();
    update();
    $('catalogue').scrollIntoView({ behavior: 'smooth' });
  }

  /* Événements ------------------------------------------------------------ */

  $('tabs').addEventListener('click', event => {
    const tab = event.target.closest('.tab');
    if (!tab) return;
    setCategory(tab.dataset.cat);
    if ($('catalogue').getBoundingClientRect().top < 0) $('catalogue').scrollIntoView({ behavior: 'smooth' });
  });

  $('tiles').addEventListener('click', event => {
    const tile = event.target.closest('.tile');
    if (tile) setCategory(tile.dataset.cat, { scroll: true });
  });

  $('picks').addEventListener('click', event => {
    const pick = event.target.closest('.pick');
    if (pick) setCategory(pick.dataset.cat, { scroll: true });
  });

  $('feature').addEventListener('click', event => {
    const button = event.target.closest('[data-cat]');
    if (button) setCategory(button.dataset.cat, { scroll: true });
  });

  $('ticker').addEventListener('click', event => {
    const button = event.target.closest('.ticker__item');
    if (button) setBrand(button.dataset.brand);
  });

  $('subs').addEventListener('click', event => {
    const chip = event.target.closest('.chip');
    if (!chip) return;
    state.sub = chip.dataset.sub;
    renderSubs();
    renderBrandOptions();
    update();
  });

  $('brand').addEventListener('change', event => { state.brand = event.target.value; update(); });
  $('sort').addEventListener('change', event => { state.sort = event.target.value; update(); });

  let typingTimer;
  $('q').addEventListener('input', event => {
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => { state.query = event.target.value.trim(); update(); }, 160);
  });

  $('reset').addEventListener('click', () => {
    $('q').value = '';
    $('sort').value = '';
    Object.assign(state, { brand: '', query: '', sort: '' });
    setCategory('');
  });

  $('more').addEventListener('click', renderMore);

  const feedObserver = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) renderMore();
  }, { rootMargin: '900px' });
  feedObserver.observe($('sentinel'));

  // #chaussures, #old-money… ouvrent directement la bonne catégorie
  const openFromHash = () => {
    const hash = location.hash.slice(1);
    if (filterLabel[hash]) setCategory(hash, { scroll: true, updateHash: false });
  };
  window.addEventListener('hashchange', openFromHash);

  if (filterLabel[location.hash.slice(1)]) openFromHash();
  else setCategory('', { updateHash: false });
})();
