// Initialize the controls of the pre-rendered carousel without replacing any cards.
(() => {
  const deck = document.querySelector('[data-home-deck]');
  const bar = document.querySelector('[data-deck-controls]');
  if (!deck || !bar) return;
  const slides = Array.from(deck.querySelectorAll('[data-deck-slide]'));
  const dots = Array.from(bar.querySelectorAll('[data-deck-index]'));
  const prev = bar.querySelector('[data-deck-action="prev"]');
  const next = bar.querySelector('[data-deck-action="next"]');
  const status = bar.querySelector('[data-deck-status]');
  if (slides.length < 2 || dots.length !== slides.length || !prev || !next) {
    bar.hidden = true;
    return;
  }
  let current = 0, start = null, animations = [];
  function announce() {
    if (!status) return;
    const lang = document.documentElement.lang === 'en' ? 'en' : 'ko';
    const name = slides[current].querySelector('h3')?.dataset[lang] || '';
    const value = lang === 'ko' ? name + ', ' + (current + 1) + '/' + slides.length : name + ', ' + (current + 1) + ' of ' + slides.length;
    if (status.textContent !== value) status.textContent = value;
  }
  function select(index, direction = 0, announceChange = true) {
    const old = current;
    const target = (index % slides.length + slides.length) % slides.length;
    if (old === target) return;
    const busy = animations.some(a => a.playState === 'running' || a.playState === 'pending');
    animations.forEach(a => a.cancel());
    animations = [];
    const focusWasInside = slides[old].contains(document.activeElement);
    current = target;
    slides.forEach((slide, i) => {
      slide.inert = i !== current;
      if (i === current) slide.removeAttribute('aria-hidden'); else slide.setAttribute('aria-hidden','true');
      dots[i].setAttribute('aria-current', String(i === current));
    });
    if (focusWasInside) dots[current].focus({ preventScroll: true });
    if (announceChange) announce();
    if (busy || matchMedia('(prefers-reduced-motion: reduce)').matches || typeof slides[old].animate !== 'function') return;
    const step = direction || Math.sign(current - old);
    const frame = x => ({ transform: 'translateX(' + x + '%)', visibility: 'visible' });
    const timing = { duration: 350, easing: 'ease-in-out' };
    animations = [slides[old].animate([frame(0), frame(-102 * step)], timing), slides[current].animate([frame(102 * step), frame(0)], timing)];
  }
  prev.disabled = false; next.disabled = false;
  prev.addEventListener('click', () => select(current - 1, -1));
  next.addEventListener('click', () => select(current + 1, 1));
  dots.forEach((b,i) => { b.disabled = false; b.addEventListener('click', () => select(i)); });
  bar.addEventListener('keydown', e => {
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const step = e.key === 'ArrowLeft' ? -1 : 1;
    select(current + step, step);
    dots[current].focus({ preventScroll: true });
  });
  deck.addEventListener('touchstart', e => { start = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, id: e.touches[0].identifier } : null; }, { passive: true });
  deck.addEventListener('touchmove', e => { if (e.touches.length !== 1) start = null; }, { passive: true });
  deck.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  deck.addEventListener('touchend', e => {
    const from = start; start = null;
    if (!from || e.touches.length || e.changedTouches.length !== 1 || e.changedTouches[0].identifier !== from.id) return;
    const t = e.changedTouches[0], dx = t.clientX - from.x, dy = t.clientY - from.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) select(current + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  }, { passive: true });
  document.addEventListener('site:languagechange', announce);
})();
