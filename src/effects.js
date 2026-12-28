// Small effects outside the 3D scene. Everything is readable without them; none run in the simple view or with reduced motion.
// Word reveal and scrubbed quote: idea from Meng To's skills "masked-reveal" and "scroll-scrubbed-word-reveal" (MIT), written anew without GSAP.
const words = (el) => {
  const out = [];
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  for (const n of nodes) {
    const box = document.createDocumentFragment();
    for (const part of n.data.split(/(\s+)/)) {
      if (!part.trim()) { box.append(part); continue; }
      const mask = document.createElement('span'), w = document.createElement('span');
      mask.className = 'mask'; w.className = 'word'; w.textContent = part; mask.append(w); box.append(mask); out.push(w);
    }
    n.replaceWith(box);
  }
  return out;
};

export function effects(off) {
  // simple view: one button on every page, remembered on this device
  const button = document.querySelector('.simple-switch');
  if (button) {
    button.hidden = false;
    button.addEventListener('click', () => {
      const on = !document.documentElement.classList.contains('simple');
      try { on ? localStorage.setItem('simple', '1') : localStorage.removeItem('simple'); } catch {}
      const u = new URL(location.href); u.hash = ''; on ? u.searchParams.set('simple', '1') : u.searchParams.delete('simple');
      location.replace(u);
    });
  }
  filter();
  if (off || !('IntersectionObserver' in window)) return;

  const io = new IntersectionObserver((all) => all.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  // headings rise word by word; only those still below the screen, so nothing visible ever disappears
  document.querySelectorAll('[data-rise], .service > h3').forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    words(el).forEach((w, i) => { w.style.transitionDelay = `${Math.min(i * 40, 480)}ms`; });
    el.classList.add('rise'); io.observe(el);
  });
  document.querySelectorAll('.uses').forEach((el) => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('folded'); io.observe(el); } });

  // things that follow the scroll: the big quote and the ruler on the experience page
  const quote = document.querySelector('[data-scrub]'), parts = quote ? words(quote) : [];
  const ruler = document.querySelector('.ruler i'), list = document.querySelector('.years');
  if (quote) quote.classList.add('scrub');
  let frame = 0;
  const run = () => {
    frame = 0;
    if (quote) {
      const r = quote.getBoundingClientRect(), p = (innerHeight * 0.88 - r.top) / (innerHeight * 0.45 + r.height * 0.5) * (parts.length + 3);
      if (r.top < innerHeight && r.bottom > 0) parts.forEach((w, i) => { w.style.opacity = Math.min(1, Math.max(0.28, p - i)); });
    }
    if (ruler && list) { const r = list.getBoundingClientRect(); ruler.style.transform = `scaleY(${Math.min(1, Math.max(0, (innerHeight * 0.55 - r.top) / r.height))})`; }
  };
  addEventListener('scroll', () => { frame ||= requestAnimationFrame(run); }, { passive: true });
  addEventListener('resize', run); run();
}

// Experience page: show one kind of work at a time
function filter() {
  const bar = document.querySelector('.kinds'); if (!bar) return;
  bar.hidden = false;
  const note = document.querySelector('.count');
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    bar.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    const kind = b.dataset.kind; let n = 0;
    document.querySelectorAll('.year-group').forEach((g) => {
      let some = false;
      g.querySelectorAll('.job').forEach((j) => { const ok = !kind || j.dataset.kind.split(' ').includes(kind); j.hidden = !ok; if (ok) { some = true; n++; } });
      g.hidden = !some;
    });
    note.textContent = `${n} entries`;
    dispatchEvent(new Event('resize'));
  });
}
