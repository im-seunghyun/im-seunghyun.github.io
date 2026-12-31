// Static cards are already present before the first paint. Reuse them when filtering.
(() => {
  if (document.body.dataset.view !== 'catalog') return;
  const grid = document.querySelector('[data-catalog-grid]');
  const count = document.querySelector('#count');
  const category = document.querySelector('#category');
  const search = document.querySelector('#search');
  const bar = document.querySelector('.catalogbar');
  const pages = document.querySelector('.pagination');
  const empty = document.querySelector('#empty');
  const more = document.querySelector('#catalog-more');
  if (!grid || !count || !category || !search || !bar || !pages || !empty) return;
  const all = [...grid.children, ...(more ? more.content.children : [])];
  const perPage = 12;
  const names = {
    education: ['교육', 'Education'], utilities: ['유틸리티', 'Utilities'],
    agriculture: ['농업', 'Agriculture'], productivity: ['생산성', 'Productivity'],
    life: ['생활', 'Lifestyle']
  };
  let page = 1, total = all.length, pageCount = Math.max(1, Math.ceil(total / perPage));
  function option(value, labels) {
    const o = document.createElement('option');
    o.value = value; o.dataset.ko = labels[0]; o.dataset.en = labels[1]; return o;
  }
  category.append(option('', ['전체', 'All']));
  for (const c of new Set(all.map(a => a.dataset.category))) category.append(option(c, names[c] || [c, c]));
  bar.hidden = all.length < 13;
  function syncLabels() {
    const ko = document.documentElement.lang === 'ko';
    const koCount = '총 ' + total + '개의 앱';
    const enCount = total + ' ' + (total === 1 ? 'app' : 'apps');
    count.dataset.ko = koCount; count.dataset.en = enCount;
    const cs = count.querySelector('.text-ko'), es = count.querySelector('.text-en');
    if (cs && cs.textContent !== koCount) cs.textContent = koCount;
    if (es && es.textContent !== enCount) es.textContent = enCount;
    for (const b of pages.children) {
      const n = Number(b.dataset.page);
      b.setAttribute('aria-label', ko ? n + '페이지' : 'Page ' + n);
      if (n === page) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    }
  }
  function syncPages() {
    const wanted = pageCount > 1 ? pageCount : 0;
    if (pages.children.length !== wanted) {
      const buttons = [];
      for (let i = 1; i <= wanted; i++) {
        const b = document.createElement('button');
        b.type = 'button'; b.dataset.page = String(i); b.textContent = String(i);
        b.addEventListener('click', () => {
          if (page === i) return;
          page = i; render(); grid.scrollIntoView({ block: 'start' });
        });
        buttons.push(b);
      }
      pages.replaceChildren(...buttons);
    }
  }
  function render() {
    const q = search.value.trim().toLowerCase();
    const filtered = all.filter(a => {
      const h = a.querySelector('h3');
      const haystack = [h?.dataset.ko, h?.dataset.en, a.dataset.category, a.dataset.keywords].join(' ').toLowerCase();
      return (!category.value || category.value === a.dataset.category) && haystack.includes(q);
    });
    total = filtered.length;
    pageCount = Math.max(1, Math.ceil(total / perPage));
    page = Math.min(page, pageCount);
    const shown = filtered.slice((page - 1) * perPage, page * perPage);
    const current = Array.from(grid.children);
    if (current.length !== shown.length || current.some((a, i) => a !== shown[i])) grid.replaceChildren(...shown);
    empty.hidden = total !== 0;
    syncPages();
    syncLabels();
    translate(grid); // Newly attached cards only; no card replacement.
  }
  search.addEventListener('input', () => { page = 1; render(); });
  category.addEventListener('change', () => { page = 1; render(); });
  document.addEventListener('site:languagechange', syncLabels);
  // Initial cards are already identical to the first page; do not rebuild them.
  syncPages(); syncLabels(); translate();
})();
