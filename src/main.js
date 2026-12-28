import { start } from './journey.js';
import { effects } from './effects.js';
import { controls } from './controls.js';
import { letters } from './letters.js';

const root = document.documentElement;
const journey = document.querySelector('.journey');
const stage = document.querySelector('.stage');
const panels = [...document.querySelectorAll('.panel')];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const simple = root.classList.contains('simple');

async function run() {
  if (calm.matches || simple || !journey) return;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const probe = document.createElement('canvas').getContext('webgl2');
  if (!probe) return;
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  try { await Promise.all([document.fonts.load('500 40px "Host Grotesk"')]); } catch {}

  root.classList.add('live');
  stage.prepend(canvas);
  let world;
  try { world = start(canvas, stage, panels, document.querySelector('.tags')); } catch (e) { root.classList.remove('live'); canvas.remove(); return; }

  const n = panels.length, way = () => journey.offsetHeight - stage.clientHeight;
  // every way of moving ends here: the page scrolls to that place, so all of them always agree
  const go = (u) => scrollTo({ top: journey.offsetTop + Math.min(n - 1, Math.max(0, u)) / (n - 1) * way(), behavior: 'instant' });
  let desk;
  let goal = 0, now = -1, frame = 0, before = 0, seen = true, active = -2, hand = 0, reach = 0, turn = 0, nod = 0, wantTurn = 0, wantNod = 0;
  const read = () => { const r = journey.getBoundingClientRect(); const way = r.height - stage.clientHeight; goal = way > 0 ? Math.min(1, Math.max(0, -r.top / way)) * (n - 1) : 0; };
  // text rests while its picture rests and is away while things move past it
  const show = (u) => {
    const near = Math.round(u), off = u - near, late = panels[near].classList.contains('late') ? 0.2 : 0.38;
    const i = off > 0.4 || off < -late ? -1 : near;
    if (i === active) return;
    active = i; panels.forEach((p, k) => p.classList.toggle('on', k === i));
  };
  const tick = (time) => {
    const passed = Math.min(0.3, before ? (time - before) / 1000 : 0.016);
    frame = 0; before = time;
    now += (goal - now) * (1 - Math.exp(-passed * 10));   // same feel at 60 and 120 pictures a second
    if (Math.abs(goal - now) < 0.0008) now = goal;
    hand += (reach - hand) * (1 - Math.exp(-passed * 7)); if (Math.abs(reach - hand) < 0.004) hand = reach;
    const soft = 1 - Math.exp(-passed * 5);
    turn += (wantTurn - turn) * soft; nod += (wantNod - nod) * soft;
    if (Math.abs(wantTurn - turn) < 0.003) turn = wantTurn; if (Math.abs(wantNod - nod) < 0.003) nod = wantNod;
    world.draw(now, hand, turn, nod); show(now); desk?.sync(now);
    if ((world.busy() || now !== goal || hand !== reach || turn !== wantTurn || nod !== wantNod) && seen) frame = requestAnimationFrame(tick); else before = 0;
  };
  const ask = () => { if (!frame && seen) frame = requestAnimationFrame(tick); };

  addEventListener('scroll', () => { root.classList.add('moved'); read(); ask(); }, { passive: true });
  // the closed rule turns with the mouse and opens a little when it comes near
  if (matchMedia('(hover: hover)').matches) stage.addEventListener('pointermove', (e) => { if (now > 0.6) return; wantTurn = 1 - 2 * e.clientX / stage.clientWidth; wantNod = 2 * e.clientY / stage.clientHeight - 1; reach = Math.min(1, Math.max(0, e.clientX / stage.clientWidth * 1.4 - 0.4)); ask(); });
  new ResizeObserver(() => { world.size(); read(); now = goal; world.draw(now); show(now); }).observe(stage);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; root.classList.toggle('past', !seen); if (seen) { read(); ask(); } }).observe(stage);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.remove('live'); canvas.remove(); desk?.remove(); });
  calm.addEventListener('change', () => location.reload());
  // keyboard: a focused link brings its own panel into view
  panels.forEach((p, i) => p.addEventListener('focusin', () => {
    if (i !== active) go(i);
  }));
  read(); show(goal); world.draw(goal); now = goal;
  desk = controls({ stage, canvas, panels, world, go, ask, place: () => goal, tags: document.querySelector('.tags') }); desk.sync(now);
}
run();

// Services come from data/services.js. The page holds the same text for visitors without JavaScript.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const list = document.querySelector('#services');
if (list && Array.isArray(window.SERVICES) && window.SERVICES.length) {
  list.innerHTML = window.SERVICES.map((s) => `<article class="service"><h3>${esc(s.title)}</h3><p class="for">${esc(s.forWhom)}</p><ul class="asks">${
    s.questions.map((q) => `<li>${q.picture ? `<img src="${esc(q.picture)}" alt="" width="1200" height="900" loading="lazy">` : ''}<h4>${esc(q.ask)}</h4><p>${esc(q.answer)}</p><p class="uses">From the rule: ${q.leaves.map((l) => `<b>${esc(l)}</b>`).join(', ')}</p></li>`).join('')
  }</ul></article>`).join('');
}

effects(calm.matches || simple);
letters(calm.matches || simple);
