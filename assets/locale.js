// Run before CSS and body parsing so the first painted language is correct.
(() => {
  const key = 'imseunghyun-language';
  function resolve() {
    const requested = new URLSearchParams(location.search).get('lang');
    if (requested === 'ko' || requested === 'en') return requested;
    try { return localStorage.getItem(key) === 'en' ? 'en' : 'ko'; }
    catch { return 'ko'; }
  }
  window.siteLocale = { key, resolve };
  const lang = resolve();
  document.documentElement.lang = lang;
  const title = document.querySelector('title[data-ko][data-en]');
  if (title) title.textContent = title.dataset[lang];
  const description = document.querySelector('meta[data-content-ko][data-content-en]');
  if (description) description.setAttribute('content', description.dataset[lang === 'ko' ? 'contentKo' : 'contentEn']);
})();
