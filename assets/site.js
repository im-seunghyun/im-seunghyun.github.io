const languageKey = 'imseunghyun-language';
const requested = new URLSearchParams(location.search).get('lang');
let saved; try { saved = localStorage.getItem(languageKey); } catch {}
let language = ['ko','en'].includes(requested) ? requested : saved === 'en' ? 'en' : 'ko';
const toggle = document.querySelector('#lang');
const search = document.querySelector('#search');
function translate() {
  document.documentElement.lang = language;
  document.querySelectorAll('[data-ko][data-en]').forEach(el => {
    el.textContent = el.dataset[language].replace(/\\n/g,'\n');
    if (el.tagName === 'H1') el.style.whiteSpace = 'pre-line';
  });
  if (toggle) { toggle.textContent = language === 'ko' ? 'EN' : 'KO'; toggle.setAttribute('aria-label',language === 'ko' ? 'Switch to English' : '한국어로 전환'); }
  if (search) { search.placeholder = language === 'ko' ? '앱 검색' : 'Search apps'; search.setAttribute('aria-label',search.placeholder); }
  document.querySelectorAll('a[href]').forEach(a => {
    const localizedHref = a.getAttribute('data-href-' + language);
    if (localizedHref) { a.setAttribute('href', localizedHref); return; }
    const h = a.getAttribute('href');
    if (h.startsWith('#') || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(h)) return;
    const [path,hash] = h.split('#'); const [base,query] = path.split('?');
    const params = new URLSearchParams(query); params.set('lang',language);
    a.setAttribute('href',base+'?'+params+(hash?'#'+hash:''));
  });
}
function persistLanguage() {
  try { localStorage.setItem(languageKey,language); } catch {}
  try { const url = new URL(location.href); url.searchParams.set('lang',language); history.replaceState(null,'',url); } catch {}
}
if (toggle) toggle.addEventListener('click',()=>{language=language==='ko'?'en':'ko';persistLanguage();if(typeof render==='function')render();else translate();});
translate();
const year = new Date().getFullYear();
document.querySelectorAll('[data-copyright-year]').forEach(el=>{el.textContent=year>2026?'2026–'+year:'2026';});
