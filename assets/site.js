const languageKey = window.siteLocale?.key || 'imseunghyun-language';
function resolveLanguage() {
  if (window.siteLocale) return window.siteLocale.resolve();
  const requested = new URLSearchParams(location.search).get('lang');
  if (requested === 'ko' || requested === 'en') return requested;
  try { return localStorage.getItem(languageKey) === 'en' ? 'en' : 'ko'; } catch { return 'ko'; }
}
let language = resolveLanguage();
const toggle = document.querySelector('#lang');
const search = document.querySelector('#search');
function setAttr(el, key, value) {
  if (el.getAttribute(key) !== value) el.setAttribute(key, value);
}
function translate(root = document) {
  document.documentElement.lang = language;
  const suffix = language === 'ko' ? 'Ko' : 'En';
  // Static bilingual spans are switched by CSS in the original DOM. Only
  // special nodes (title, generated select options) need a text assignment.
  root.querySelectorAll('[data-ko][data-en]:not([data-static-text])').forEach(el => {
    const value = el.dataset[language].replace(/\\n/g, '\n');
    if (el.textContent !== value) el.textContent = value;
  });
  root.querySelectorAll('[data-content-ko][data-content-en]').forEach(el => setAttr(el, 'content', el.dataset['content' + suffix]));
  root.querySelectorAll('[data-aria-ko][data-aria-en]').forEach(el => setAttr(el, 'aria-label', el.dataset['aria' + suffix]));
  root.querySelectorAll('[data-alt-en]').forEach(img => setAttr(img, 'alt', img.dataset['alt' + suffix]));
  if (toggle) {
    toggle.disabled = false;
    setAttr(toggle, 'aria-label', language === 'ko' ? 'Switch to English' : '한국어로 전환');
  }
  if (search) {
    const label = language === 'ko' ? '앱 검색' : 'Search apps';
    if (search.placeholder !== label) search.placeholder = label;
    setAttr(search, 'aria-label', label);
  }
  root.querySelectorAll('a[href]').forEach(a => {
    const localizedHref = a.getAttribute('data-href-' + language);
    if (localizedHref) { setAttr(a, 'href', localizedHref); return; }
    const h = a.getAttribute('href');
    if (!h || h.startsWith('#') || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(h)) return;
    const [path, hash] = h.split('#');
    const [base, query] = path.split('?');
    const params = new URLSearchParams(query);
    params.set('lang', language);
    setAttr(a, 'href', base + '?' + params + (hash ? '#' + hash : ''));
  });
}
function persistLanguage() {
  try { localStorage.setItem(languageKey,language); } catch {}
  try {
    const url = new URL(location.href);
    url.searchParams.set('lang',language);
    history.replaceState(history.state,'',url);
  } catch {}
}
function chooseLanguage(value, persist = false) {
  language = value;
  if (persist) persistLanguage();
  translate();
  document.dispatchEvent(new CustomEvent('site:languagechange'));
}
if (toggle) toggle.addEventListener('click', () => chooseLanguage(language === 'ko' ? 'en' : 'ko', true));
translate();
// A restored history entry retains an explicit URL language. Unqualified
// entries follow the current saved preference after back/forward navigation.
window.addEventListener('pageshow', event => {
  if (event.persisted) {
    const resolved = resolveLanguage();
    if (resolved !== language) chooseLanguage(resolved); else translate();
  }
});
const year = new Date().getFullYear();
document.querySelectorAll('[data-copyright-year]').forEach(el=>{el.textContent=year>2026?'2026–'+year:'2026';});

// Keep anchor destinations below the sticky header at every viewport width.
(() => {
  const header = document.querySelector('header');
  if (!header) return;
  function updateHeaderOffset() {
    const height = Math.ceil(header.getBoundingClientRect().height);
    const value = (height + 12) + 'px';
    if (document.documentElement.style.getPropertyValue('--header-offset') !== value) document.documentElement.style.setProperty('--header-offset', value);
  }
  updateHeaderOffset();
  window.addEventListener('resize', updateHeaderOffset);
  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(updateHeaderOffset);
    observer.observe(header);
  }
})();

// Keep the homepage's two final sections distinguishable when the browser
// would otherwise clamp both native fragment jumps to the same scroll limit.
// Use native fragments (including deep links and history), not extra page space.
(() => {
  const about = document.querySelector('#home #about');
  const support = document.querySelector('#home #support');
  if (!about || !support) return;

  function updateAboutOffset() {
    const root = document.documentElement;
    const viewport = root.clientHeight;
    const pageHeight = root.scrollHeight;
    const padding = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
    const aboutRect = about.getBoundingClientRect();
    const supportRect = support.getBoundingClientRect();
    const aboutTop = aboutRect.top + window.scrollY;
    const aboutBottom = aboutRect.bottom + window.scrollY;
    const supportTop = supportRect.top + window.scrollY;
    const maxScroll = Math.max(0, pageHeight - viewport);
    const clamp = y => Math.max(0, Math.min(y, maxScroll));
    const aboutDestination = clamp(aboutTop - padding);
    const supportDestination = clamp(supportTop - padding);
    // Leave the whole About section visible when space permits, while giving
    // Developer its own later destination. No adjustment is needed when the
    // natural destinations are already far enough apart.
    const gap = Math.min(160, viewport * 0.20, Math.max(0, pageHeight - aboutBottom - 24), supportDestination);
    const destination = Math.min(aboutDestination, supportDestination - gap);
    const offset = Math.max(0, aboutTop - padding - destination);
    const margin = offset + 'px';
    if (about.style.scrollMarginTop !== margin) about.style.scrollMarginTop = margin;
    return destination;
  }

  const links = document.querySelectorAll('header .navlinks a[href^="#"]');
  function indicateLocation() {
    links.forEach(link => {
      if (link.getAttribute('href') === location.hash) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  links.forEach(link => link.addEventListener('click', updateAboutOffset));
  window.addEventListener('hashchange', indicateLocation);
  window.addEventListener('resize', updateAboutOffset);
  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(updateAboutOffset);
    observer.observe(document.body);
    const header = document.querySelector('header');
    if (header) observer.observe(header);
    observer.observe(about);
    observer.observe(support);
  }
  updateAboutOffset();
  indicateLocation();
  // Correct a deep link only if it was present at entry, has not already
  // landed correctly, and the visitor has not interacted in the meantime.
  const initialAbout = location.hash === '#about';
  let interacted = false;
  if (initialAbout) {
    ['pointerdown', 'wheel', 'keydown', 'touchstart'].forEach(type => {
      window.addEventListener(type, () => { interacted = true; }, { once: true, passive: true });
    });
  }
  window.addEventListener('load', () => {
    const destination = updateAboutOffset();
    if (initialAbout && !interacted && location.hash === '#about' && Math.abs(window.scrollY - destination) > 2) {
      window.scrollTo({ top: destination, behavior: 'instant' });
    }
  }, { once: true });
})();
