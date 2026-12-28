// Ways to move through the story besides scrolling: slider, two buttons, arrow keys, dragging the picture, pushing the box,
// clicking a piece of the rule, a group name or a figure. All of them call go(place).
const SAYS = [
  ['New? I’ll take one.', 'It breaks sometimes. I don’t mind.', 'I had it before anybody else.'],
  ['I can see where this goes.', 'Not perfect yet, but I’m in.', 'I already told my friends.'],
  ['Who else has bought it?', 'Show me that it works.', 'Call me when others use it.', 'What if it breaks?'],
  ['Everybody at work has one now.', 'All right, all right.', 'Is there a discount?'],
  ['My old one still works.', 'I never needed it before.', 'Do they still make the old one?'],
];
const DONE = ['Bought it!', 'Would buy it again.', 'Where was this before?'];
const STOP = [11, 12, 15, 16, 16];                         // group of figures -> place in the story
const TAG = [[11, 0], [12, 1], [13, -1], [15, 2], [16, 3], [16, 4]];
const arrow = (d) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export function controls({ stage, canvas, panels, world, go, ask, place, tags }) {
  const last = panels.length - 1, near = () => Math.round(place());
  const names = panels.map((p, i) => i ? p.querySelector('.leaf').textContent : 'Start');

  /* ---------- slider with buttons ---------- */
  const desk = document.createElement('div');
  desk.className = 'desk'; desk.setAttribute('role', 'group'); desk.setAttribute('aria-label', 'Move through the story');
  desk.innerHTML = `<button type="button" class="step back" aria-label="Back">${arrow('M15 5l-7 7 7 7')}</button>
    <div class="mid"><p><b></b><span></span></p><input type="range" min="0" max="${last}" step="0.01" aria-label="Place in the story"></div>
    <button type="button" class="step on" aria-label="Next">${arrow('M9 5l7 7-7 7')}</button>`;
  stage.append(desk);
  const range = desk.querySelector('input'), title = desk.querySelector('b'), count = desk.querySelector('.mid span'), back = desk.querySelector('.back'), next = desk.querySelector('.on');
  let held = false;
  back.onclick = () => go(near() - 1);
  next.onclick = () => go(near() + 1);
  range.addEventListener('pointerdown', () => { held = true; });
  range.addEventListener('input', () => go(+range.value));
  range.addEventListener('change', () => { held = false; go(Math.round(+range.value)); });
  const KEYS = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 3, PageDown: -3, Home: -99, End: 99 };
  range.addEventListener('keydown', (e) => { if (e.key in KEYS) { e.preventDefault(); e.stopPropagation(); go(near() + KEYS[e.key]); } });
  addEventListener('keydown', (e) => {                      // left and right work without choosing the slider first
    if ((e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const r = stage.getBoundingClientRect(); if (r.bottom < innerHeight * 0.6 || r.top > innerHeight * 0.4) return;
    e.preventDefault(); go(near() + (e.key === 'ArrowRight' ? 1 : -1));
  });

  /* ---------- names of the groups are buttons ---------- */
  tags.removeAttribute('aria-hidden');
  [...tags.children].forEach((li, k) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = li.textContent; li.replaceChildren(b);
    const wave = () => { if (TAG[k][1] >= 0) { world.cheer(TAG[k][1]); ask(); } };
    b.onclick = () => { go(TAG[k][0]); wave(); }; b.addEventListener('pointerenter', wave);
  });

  /* ---------- a figure says what it thinks ---------- */
  const talk = document.createElement('p'); talk.className = 'talk'; talk.setAttribute('aria-hidden', 'true'); stage.append(talk);
  let who = -1, turn = 0, hush = 0;
  const say = (hit) => {
    who = hit.k; const from = hit.yes ? DONE : SAYS[hit.group]; talk.textContent = from[turn++ % from.length];
    world.poke(hit.k); talk.classList.remove('on'); void talk.offsetWidth; talk.classList.add('on'); clearTimeout(hush); hush = setTimeout(quiet, 2600); put(); ask();
  };
  const quiet = () => { who = -1; talk.classList.remove('on'); };
  const put = () => {
    if (who < 0) return; const p = world.headOf(who), half = talk.offsetWidth / 2 + 10;
    talk.style.left = `${Math.min(stage.clientWidth - half, Math.max(half, p.x))}px`; talk.style.top = `${p.y}px`;
  };

  /* ---------- mouse and finger ---------- */
  let drag = null, moved = false, look = 0;
  const free = (e) => !e.target.closest('a, button, input, .desk') && (e.pointerType !== 'mouse' || e.target === canvas);
  stage.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button || !free(e)) return;
    const hit = world.pick(e.clientX, e.clientY, e.pointerType === 'mouse' ? 30 : 44);
    drag = { x: e.clientX, y: e.clientY, from: place(), hit, id: e.pointerId }; moved = false;
  });
  addEventListener('pointermove', (e) => {
    if (drag && e.pointerId === drag.id) {
      const dx = e.clientX - drag.x;
      if (!moved && Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(e.clientY - drag.y)) { moved = true; stage.classList.add('dragging'); quiet(); }
      // the box follows the hand; the picture is pulled the other way, like turning a page
      if (moved) go(drag.from + dx / Math.max(240, stage.clientWidth * 0.32) * (drag.hit?.kind === 'box' ? 1 : -1));
      return;
    }
    if (e.pointerType !== 'mouse' || look) return;
    look = requestAnimationFrame(() => {
      look = 0; const hit = e.target === canvas ? world.pick(e.clientX, e.clientY) : null;
      canvas.style.cursor = hit ? (hit.kind === 'box' ? 'grab' : 'pointer') : '';
      if (hit?.kind === 'buyer' && hit.k !== who) say(hit);
    });
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null; stage.classList.remove('dragging');
    if (moved) { const at = place(), by = at - d.from; go(Math.abs(by) > 0.15 ? (by > 0 ? Math.ceil(at - 0.15) : Math.floor(at + 0.15)) : Math.round(d.from)); return; }
    if (e.type === 'pointercancel' || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 7 || !d.hit) return;
    if (d.hit.kind === 'buyer') { say(d.hit); if (e.pointerType === 'mouse') go(STOP[d.hit.group]); }
    else if (d.hit.kind === 'box') go(near() + 1);
    else if (near() < 10) go(near() === 0 || d.hit.i === near() ? near() + 1 : d.hit.i);
  };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);

  let shown = -1, sold = -1;
  return {
    remove() { desk.remove(); talk.remove(); },
    sync(now) {
      const i = Math.round(now); put();
      if (!held) range.value = now;
      range.style.setProperty('--done', now / last);
      if (i !== shown) { shown = i; title.textContent = names[i]; range.setAttribute('aria-valuetext', `${names[i]}, ${i + 1} of ${last + 1}`); back.disabled = i === 0; next.disabled = i === last; }
      const s = now > 9.6 ? world.bought() : -2;
      if (s !== sold) { sold = s; count.innerHTML = s < 0 ? 'Drag, tap or scroll' : `${s} of 200<span class="more"> have bought it</span>`; }
    },
  };
}
