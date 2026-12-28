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

  tiltPictures(); rulerEdge(); tiles();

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

// pictures lean towards the mouse, light follows it
function tiltPictures() {
  if (!matchMedia('(hover: hover)').matches) return;
  document.querySelectorAll('.asks img').forEach((img) => {
    const pic = document.createElement('span'); pic.className = 'pic'; img.replaceWith(pic); pic.append(img);
    pic.addEventListener('pointermove', (e) => {
      const r = pic.parentNode.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / pic.offsetHeight;
      pic.classList.add('near'); pic.style.setProperty('--x', `${x * 100}%`); pic.style.setProperty('--y', `${y * 100}%`);
      pic.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 7}deg) rotateY(${(x - 0.5) * 9}deg)`;
    });
    pic.addEventListener('pointerleave', () => { pic.classList.remove('near'); pic.style.transform = ''; });
  });
}

// Tiles are thick blocks on springs. The one under the mouse rises and leans to it, its neighbours give way, a press pushes it in.
function tiles() {
  document.querySelectorAll('.bento').forEach((shelf) => {
    const all = [...shelf.querySelectorAll('.tile')].map((li) => ({ li, a: li.firstElementChild, v: [0, 0, 0], s: [0, 0, 0], to: [0, 0, 0], down: false }));
    shelf.classList.add('springy');
    let frame = 0, before = 0, over = null;
    const move = (time) => {
      let dt = Math.min(0.032, before ? (time - before) / 1000 : 0.016), still = true; before = time; frame = 0;
      for (const t of all) {
        for (let half = 0; half < 2; half++) for (let i = 0; i < 3; i++) {
          const want = i === 2 && t.down ? -26 : t.to[i], pull = t.down ? 900 : 230, brake = t.down ? 40 : 13;
          t.v[i] += ((want - t.s[i]) * pull - t.v[i] * brake) * dt / 2; t.s[i] += t.v[i] * dt / 2;
          if (Math.abs(want - t.s[i]) > 0.03 || Math.abs(t.v[i]) > 0.3) still = false;
        }
        const [rx, ry, z] = t.s, rest = Math.abs(rx) + Math.abs(ry) + Math.abs(z) < 0.08;
        t.a.style.transform = rest ? '' : `translateZ(${z.toFixed(2)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        t.li.style.setProperty('--lift', Math.max(-0.5, z / 60).toFixed(3));
      }
      if (still) before = 0; else frame = requestAnimationFrame(move);
    };
    const ask = () => { frame ||= requestAnimationFrame(move); };
    const point = (hit, x, y) => {
      if (hit !== over) { over?.li.classList.remove('near'); hit?.li.classList.add('near'); over = hit; }
      const h = hit?.li.getBoundingClientRect();
      for (const t of all) {
        if (!hit) { t.to = [0, 0, 0]; continue; }
        const r = t.li.getBoundingClientRect();
        if (t === hit) {
          const px = Math.min(1, Math.max(0, (x - r.left) / r.width)), py = Math.min(1, Math.max(0, (y - r.top) / r.height)), wide = Math.min(1, 300 / r.width), high = Math.min(1, 260 / r.height);
          t.to = [(0.5 - py) * 30 * high, (px - 0.5) * 34 * wide, 60]; t.li.style.setProperty('--x', `${px * 100}%`); t.li.style.setProperty('--y', `${py * 100}%`);
        } else {                                              // neighbours lean away, less the further they are
          const dx = (r.left + r.width / 2 - h.left - h.width / 2) / 300, dy = (r.top + r.height / 2 - h.top - h.height / 2) / 260, far = Math.hypot(dx, dy) || 1, k = Math.max(0, 1 - far / 2.6);
          t.to = [-dy / far * 9 * k, dx / far * 9 * k, -34 * k];
        }
      }
      ask();
    };
    const of = (e) => all.find((t) => t.li === e.target.closest?.('.tile')) || null;
    shelf.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') point(of(e), e.clientX, e.clientY); });
    shelf.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') point(null); });
    shelf.addEventListener('pointerdown', (e) => {
      const t = of(e); if (!t || e.button) return; point(t, e.clientX, e.clientY); t.down = true; ask();
      const r = t.li.getBoundingClientRect(), ring = document.createElement('i'); ring.className = 'ring';
      ring.style.left = `${e.clientX - r.left}px`; ring.style.top = `${e.clientY - r.top}px`; const hold = document.createElement('i'); hold.className = 'rings'; hold.append(ring); t.a.append(hold); setTimeout(() => hold.remove(), 700);
    });
    const up = (e) => { let was = false; all.forEach((t) => { was ||= t.down; t.down = false; }); if (was) { if (e.pointerType !== 'mouse') point(null); ask(); } };
    addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('dragend', up); addEventListener('pageshow', () => { all.forEach((t) => { t.down = false; }); point(null); });
    shelf.addEventListener('focusin', (e) => { const t = of(e); if (t && t.a.matches(':focus-visible')) { const r = t.li.getBoundingClientRect(); point(t, r.left + r.width * 0.72, r.top + r.height * 0.3); } });
    shelf.addEventListener('focusout', () => point(null));
  });
}

// the ruler edge: marks grow near the mouse and the place is read off in centimetres
function rulerEdge() {
  const box = document.querySelector('.ticks'); if (!box) return;
  const c = document.createElement('canvas'), q = c.getContext('2d'); if (!q) return;
  box.append(c); box.classList.add('alive');
  const css = getComputedStyle(document.documentElement), cream = css.getPropertyValue('--cream'), brass = css.getPropertyValue('--brass');
  let W = 0, H = 0, at = 0, want = 0, power = 0, on = 0, frame = 0;
  const paint = () => {
    frame = 0; at += (want - at) * 0.25; power += (on - power) * 0.14;
    if (Math.abs(want - at) < 0.2) at = want; if (Math.abs(on - power) < 0.01) power = on;
    q.clearRect(0, 0, W, H);
    for (let k = 0, x = 0.5; x < W; k++, x += 12) {
      const big = k % 10 === 0, half = k % 5 === 0, d = (x - at) / 90, lift = Math.exp(-d * d) * power;
      q.fillStyle = cream; q.globalAlpha = big ? 1 : 0.55 + 0.45 * lift;
      q.fillRect(x, 0, big ? 1.5 : 1, H * ((big ? 0.42 : half ? 0.3 : 0.2) + 0.3 * lift));
    }
    if (power > 0.01) {
      q.globalAlpha = power; q.fillStyle = brass; q.fillRect(at, 0, 1.5, H);
      q.font = '500 15px "Host Grotesk"'; q.textAlign = at > W - 90 ? 'right' : 'left';
      q.fillText(`${(at / 120).toFixed(1)} cm`, at + (at > W - 90 ? -10 : 10), H - 10);
    }
    q.globalAlpha = 1;
    if (at !== want || power !== on) ask();
  };
  const ask = () => { frame ||= requestAnimationFrame(paint); };
  new ResizeObserver(() => { const s = Math.min(2, devicePixelRatio || 1); W = box.clientWidth; H = box.clientHeight; c.width = W * s; c.height = H * s; q.setTransform(s, 0, 0, s, 0, 0); ask(); }).observe(box);
  box.addEventListener('pointermove', (e) => { want = e.clientX; if (!on && power < 0.05) at = want; on = 1; ask(); });
  box.addEventListener('pointerleave', () => { on = 0; ask(); });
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
