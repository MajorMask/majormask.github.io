// Recruiter page: about two thousand beads that are a mess from everywhere except one place. From there they form a picture.
// Nothing is faked: every bead lies somewhere on the line between the eye and its dot in the picture, near or far. Turn it and the picture falls apart.
// One number, u, moves everything. u = 3 means "picture 3, seen from the right place"; u = 2.7 is the same beads seen 31 degrees too early.
import {
  WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, MeshPhysicalMaterial, MeshStandardMaterial,
  InstancedMesh, SphereGeometry, Color, Fog, PMREMGenerator, SRGBColorSpace, DynamicDrawUsage,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const CREAM = '#F6EDDC', BRASS = '#D2A862', LEAF = '#7FAE97', DEEP = '#2C6A55', NIGHT = '#14342A';
const D = 15, STEP = 105, EARLY = 0.3, REACH = 4.3;          // eye distance, degrees between pictures, how far off a closed one is, depth of the mess
const RAD = Math.PI / 180;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- the pictures, drawn on a 100 x 100 sheet ---------- */
const round = (q, x, y, w, h, r, c) => { q.fillStyle = c; q.beginPath(); q.roundRect(x, y, w, h, r); q.fill(); };
const disc = (q, x, y, r, c) => { q.fillStyle = c; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill(); };
const line = (q, w, c, ...p) => { q.strokeStyle = c; q.lineWidth = w; q.lineCap = 'round'; q.beginPath(); q.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) q.lineTo(p[i], p[i + 1]); q.stroke(); };
const cut = (q, fn) => { q.globalCompositeOperation = 'destination-out'; fn(); q.globalCompositeOperation = 'source-over'; };
const ask = (body, dot) => (q) => {
  q.strokeStyle = body; q.lineWidth = 14; q.lineCap = 'butt';
  q.beginPath(); q.arc(50, 31, 21, Math.PI * 1.02, Math.PI * 2.2); q.bezierCurveTo(61, 53, 50, 53, 50, 71); q.stroke();
  disc(q, 50, 87, 8.6, dot);
};
const PICTURES = [
  ask(CREAM, BRASS),
  (q) => {                                                     // a full glass
    q.strokeStyle = LEAF; q.lineWidth = 7; q.beginPath(); q.roundRect(66, 38, 22, 34, 11); q.stroke();
    round(q, 22, 24, 48, 70, 6, LEAF); round(q, 27, 30, 38, 58, 3, BRASS);
    for (const x of [35, 46, 57]) cut(q, () => round(q, x - 1.3, 46, 2.6, 34, 1.3, '#000'));
    for (const [x, y, r] of [[27, 23, 10], [41, 17, 12], [56, 20, 11], [66, 26, 8]]) disc(q, x, y, r, CREAM);
    round(q, 20, 23, 52, 11, 5, CREAM);
  },
  (q) => {                                                     // a clock with a piece at the start that nobody measures
    disc(q, 50, 50, 45, LEAF); disc(q, 50, 50, 38, CREAM);
    q.fillStyle = BRASS; q.beginPath(); q.moveTo(50, 50); q.arc(50, 50, 38, -Math.PI / 2, 0.1); q.closePath(); q.fill();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; line(q, 3, DEEP, 50 + 31 * Math.sin(a), 50 - 31 * Math.cos(a), 50 + 34 * Math.sin(a), 50 - 34 * Math.cos(a)); }
    line(q, 5, DEEP, 50, 50, 50, 24); line(q, 5, DEEP, 50, 50, 70, 53); disc(q, 50, 50, 5, DEEP);
  },
  (q) => {                                                     // a crate with one bottle missing
    for (const [i, x] of [16, 37, 58, 79].entries()) {
      if (i === 2) continue;
      const c = i === 1 ? LEAF : CREAM; round(q, x - 8, 26, 16, 40, 5, c); round(q, x - 4, 10, 8, 20, 2, c); round(q, x - 5, 8, 10, 5, 2, BRASS);
    }
    for (const y of [56, 75]) round(q, 3, y, 89, 14, 2, BRASS);
    round(q, 3, 52, 7, 42, 2, BRASS); round(q, 85, 52, 7, 42, 2, BRASS);
  },
  (q) => {                                                     // a cloud with its electricity
    for (const [x, y, r] of [[25, 45, 17], [46, 32, 22], [70, 41, 18], [84, 50, 12]]) disc(q, x, y, r, CREAM);
    round(q, 10, 42, 86, 20, 10, CREAM);
    cut(q, () => { q.lineWidth = 6; q.lineJoin = 'round'; bolt(q); q.stroke(); });
    q.fillStyle = BRASS; bolt(q); q.fill();
  },
  (q) => {                                                     // month one: two people talking
    round(q, 4, 10, 60, 42, 12, CREAM); q.fillStyle = CREAM; q.beginPath(); q.moveTo(16, 48); q.lineTo(16, 66); q.lineTo(34, 50); q.fill();
    cut(q, () => round(q, 33, 39, 66, 46, 14, '#000'));
    round(q, 36, 42, 60, 40, 12, BRASS); q.fillStyle = BRASS; q.beginPath(); q.moveTo(84, 78); q.lineTo(84, 95); q.lineTo(66, 80); q.fill();
    for (const x of [52, 66, 80]) disc(q, x, 62, 3.8, DEEP);
  },
  (q) => {                                                     // month two: one out of many
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const me = r === 1 && c === 2; disc(q, 14 + c * 24, 14 + r * 24, me ? 12 : 7.4, me ? BRASS : LEAF); }
  },
  (q) => {                                                     // month three: go on, change it, or leave
    round(q, 46, 4, 8, 93, 3, LEAF);
    const arm = (y, dir, c) => { q.fillStyle = c; q.beginPath(); const a = dir > 0 ? 34 : 66, b = dir > 0 ? 82 : 18; q.moveTo(a, y); q.lineTo(b, y); q.lineTo(b + dir * 11, y + 8.5); q.lineTo(b, y + 17); q.lineTo(a, y + 17); q.fill(); };
    arm(11, 1, BRASS); arm(34, -1, CREAM); arm(57, 1, LEAF);
  },
  ask(BRASS, CREAM),
];
function bolt(q) { q.beginPath(); q.moveTo(58, 40); q.lineTo(37, 70); q.lineTo(50, 70); q.lineTo(43, 97); q.lineTo(68, 62); q.lineTo(54, 62); q.closePath(); }

let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// lay the sheet on a honeycomb and give every filled cell a bead: place, size and colour
function beadsOf(draw, n, dust) {
  const S = 300, c = document.createElement('canvas'); c.width = c.height = S;
  const q = c.getContext('2d', { willReadFrequently: true }); q.scale(S / 100, S / 100); draw(q);
  const px = q.getImageData(0, 0, S, S).data, room = n - dust;
  const cells = (s) => {
    const out = [];
    for (let r = 0, y = s / 2; y < 100; r++, y += s * 0.866) for (let x = s / 2 + (r % 2) * s / 2; x < 100; x += s) {
      const k = ((y * S / 100 | 0) * S + (x * S / 100 | 0)) * 4; if (px[k + 3] > 140) out.push([x, y, px[k], px[k + 1], px[k + 2]]);
    }
    return out;
  };
  let lo = 1.7, hi = 6;   // never finer than this, so a small picture has big beads too
   for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; cells(m).length > room ? lo = m : hi = m; }
  const list = cells(hi), size = 5 / 100, tone = new Color();
  const at = new Float32Array(n * 4), hue = new Float32Array(n * 3), order = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]]; }
  for (let i = 0; i < n; i++) {
    const b = order[i], o = b * 4;
    if (i >= room) {                                           // a little dust that belongs to no picture
      const a = rnd() * 6.28, h = (rnd() - 0.5) * 6.6, r = 2.9 + rnd() * 1.9;
      at.set([Math.cos(a) * r, h, Math.sin(a) * r, 0.016 + rnd() * 0.02], o); tone.set(rnd() > 0.5 ? BRASS : LEAF);
    } else {
      const p = list[i % list.length], spare = i >= list.length, d = (rnd() + rnd() - 1) * REACH, t = 1 + d / D;
      at.set([(p[0] - 50) * size * t, (50 - p[1]) * size * t, -d, (spare ? 0.3 : 0.475) * hi * size * t], o);
      tone.setRGB(p[2] / 255, p[3] / 255, p[4] / 255, SRGBColorSpace);
    }
    hue.set([tone.r, tone.g, tone.b], b * 3);
  }
  return { at, hue };
}

/* ---------- the scene ---------- */
function world(canvas, small) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  const scene = new Scene(), cam = new PerspectiveCamera(24, 1, 1, 60); cam.position.z = D;
  scene.fog = new Fog(NIGHT, 10, 24);
  scene.add(new HemisphereLight('#fffaf0', '#2b5a49', 1.5));
  const lamp = new DirectionalLight('#fff3dc', 2.1); lamp.position.set(-4, 7, 8); scene.add(lamp);
  const pm = new PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.42; pm.dispose();
  const n = small ? 1150 : 2300, dust = small ? 40 : 90;
  const look = small ? new MeshStandardMaterial({ roughness: 0.38, metalness: 0.12 }) : new MeshPhysicalMaterial({ roughness: 0.4, metalness: 0.14, clearcoat: 0.7, clearcoatRoughness: 0.22 });
  const mesh = new InstancedMesh(small ? new SphereGeometry(1, 10, 8) : new SphereGeometry(1, 16, 12), look, n);
  mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(DynamicDrawUsage); mesh.setColorAt(0, new Color('#fff')); mesh.instanceColor.setUsage(DynamicDrawUsage);
  scene.add(mesh);
  const M = mesh.instanceMatrix.array, C = mesh.instanceColor.array;
  const sets = PICTURES.map((p) => beadsOf(p, n, dust));
  const own = new Float32Array(n * 4), push = new Float32Array(n * 2);     // each bead: own delay and drift, and how far the hand has pushed it
  for (let i = 0; i < n; i++) { const a = rnd() * 6.28, z = rnd() * 2 - 1, k = Math.sqrt(1 - z * z); own.set([rnd(), Math.cos(a) * k, Math.sin(a) * k, z], i * 4); M[i * 16 + 15] = 1; }
  let W = 1, H = 1, unit = 0.01, cx = 0.5, cy = 0.5;

  const size = () => {
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
    const tall = W < 900;
    cx = tall ? 0.5 : 0.715; cy = tall ? 0.36 : 0.485;
    unit = 5.7 / Math.min(tall ? W * 0.96 : W * 0.46, tall ? H * 0.37 : H * 0.74);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.75 : 2)); renderer.setSize(W, H, false);
    cam.aspect = W / H; cam.fov = 2 * Math.atan(H * unit / 2 / D) / RAD;
    cam.setViewOffset(W, H, (0.5 - cx) * W, (0.5 - cy) * H, W, H);
  };

  // u: place. hand: {x, y, on} pointer in pixels. wave: seconds since the picture fell into place, or -1. lean: small tilt from the pointer
  const draw = (u, hand, wave, lean, dt) => {
    const top = sets.length - 1, i = clamp(Math.floor(u), 0, top), j = Math.min(top, i + 1), m = u < 0 ? 0 : smooth((u - i - 0.2) / 0.42);
    const A = sets[i], B = sets[j], a = (u - i) * STEP * RAD + lean[0], b = (u - j) * STEP * RAD + lean[0];
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cp = Math.cos(lean[1]), sp = Math.sin(lean[1]);
    const near = Math.abs(u - Math.round(u)), calm = 1 - smooth(near / 0.12);
    scene.fog.near = lerp(11.5, 15, calm); scene.fog.far = lerp(21.5, 60, calm);   // in place: all colours equal. off: the far ones sink into the dark
    const hx = (hand.x - cx * W) * unit, hy = (cy * H - hand.y) * unit, wide = hand.down ? 0.95 : 0.5, force = hand.on ? (hand.down ? 0.75 : 0.42) : 0;
    const ease = 1 - Math.exp(-dt * 9), back = 1 - Math.exp(-dt * 3.2); let moving = 0;
    for (let k = 0; k < n; k++) {
      const p = k * 4, s = own[p], w = m <= 0 ? 0 : m >= 1 ? 1 : smooth(m * 1.6 - s * 0.6);
      let x = 0, y = 0, z = 0, r = 0;
      if (w < 1) { const X = A.at[p], Z = A.at[p + 2]; x = X * ca + Z * sa; y = A.at[p + 1]; z = Z * ca - X * sa; r = A.at[p + 3]; }
      if (w > 0) {
        const X = B.at[p], Z = B.at[p + 2], x2 = X * cb + Z * sb, z2 = Z * cb - X * sb;
        if (w === 1) { x = x2; y = B.at[p + 1]; z = z2; r = B.at[p + 3]; }
        else { const q = Math.sin(w * Math.PI) * 1.1; x = lerp(x, x2, w) + own[p + 1] * q; y = lerp(y, B.at[p + 1], w) + own[p + 2] * q; z = lerp(z, z2, w) + own[p + 3] * q; r = lerp(r, B.at[p + 3], w); }
      }
      if (lean[1]) { const y2 = y * cp - z * sp; z = y * sp + z * cp; y = y2; }
      const t = (D - z) / D, X = x / t, Y = y / t;                                   // where the eye sees this bead
      let gx = 0, gy = 0;
      if (force) { const dx = X - hx, dy = Y - hy, d2 = dx * dx + dy * dy, f = force * Math.exp(-d2 / (wide * wide)); if (f > 0.004) { const d = Math.sqrt(d2) || 1; gx = dx / d * f; gy = dy / d * f; } }
      const e = gx || gy ? ease : back, P = k * 2; push[P] += (gx - push[P]) * e; push[P + 1] += (gy - push[P + 1]) * e;
      const far = Math.abs(push[P]) + Math.abs(push[P + 1]); if (far > moving) moving = far;
      x += push[P] * t; y += push[P + 1] * t; if (far > 0.01) z += far * 0.8;
      if (wave >= 0) { const g = (Math.sqrt(X * X + Y * Y) - wave * 5.2 + 0.3) / 0.5; r *= 1 + 0.55 * Math.exp(-g * g); }
      const o = k * 16; M[o] = M[o + 5] = M[o + 10] = r; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z;
      const c = k * 3; if (w === 0) { C[c] = A.hue[c]; C[c + 1] = A.hue[c + 1]; C[c + 2] = A.hue[c + 2]; } else if (w === 1) { C[c] = B.hue[c]; C[c + 1] = B.hue[c + 1]; C[c + 2] = B.hue[c + 2]; }
      else { C[c] = lerp(A.hue[c], B.hue[c], w); C[c + 1] = lerp(A.hue[c + 1], B.hue[c + 1], w); C[c + 2] = lerp(A.hue[c + 2], B.hue[c + 2], w); }
    }
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    renderer.render(scene, cam);
    return moving > 0.012 || !!force;
  };
  return { size, draw, centre: () => [cx * W, cy * H] };
}

// a protractor under the object: the brass mark on the scale has to meet the fixed notch
function protractor() {
  const box = document.createElement('div'); box.className = 'dial';
  let marks = ''; for (let d = -90; d <= 90; d += 3) marks += `<path d="M0-250v${d % 15 ? 7 : 14}" transform="rotate(${d})"/>`;
  box.innerHTML = `<svg viewBox="-150 -262 300 62" aria-hidden="true"><g class="scale">${marks}<path class="goal" d="M0-250v24"/></g><path class="notch" d="M0-262v9"/></svg><p></p>`;
  const scale = box.querySelector('.scale'), note = box.querySelector('p'); let said = '';
  return { box, set: (u, text) => { const off = (u - Math.round(u)) * STEP; scale.setAttribute('transform', `rotate(${off.toFixed(2)})`); box.classList.toggle('there', Math.abs(off) < 1); if (text !== said) { if (text) note.textContent = text; said = text; box.classList.toggle('quiet', !text); } } };
}

export async function angle(calm) {
  const stops = [...document.querySelectorAll('[data-stop]')]; if (!stops.length) return;
  const root = document.documentElement, cases = [...document.querySelectorAll('.case')];
  // guessing works without the 3D scene too
  const opened = new Set(); let tell = () => {};
  cases.forEach((box) => {
    const k = +box.dataset.stop, guess = box.querySelector('.guess'), answer = box.querySelector('.answer'), yours = box.querySelector('.yours'), again = box.querySelector('.again');
    let last = guess.querySelector('button');
    guess.hidden = false; again.hidden = false; box.classList.add('shut');
    box.open = (text) => {
      if (opened.has(k)) return; opened.add(k); box.classList.remove('shut');
      yours.hidden = !text; yours.textContent = text ? `Your guess: ${text}` : '';
      if (text) answer.focus({ preventScroll: true }); tell();
      // on a phone the card covers the object: move down so the visitor sees it fall into place
      const top = box.firstElementChild.getBoundingClientRect().top; if (innerWidth < 900 && root.classList.contains('turning') && top < innerHeight * 0.55) scrollBy({ top: top - innerHeight * 0.6, behavior: calm ? 'instant' : 'smooth' });
    };
    guess.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { last = b; box.open(b.textContent); } });
    again.addEventListener('click', () => { opened.delete(k); box.classList.add('shut'); last.focus({ preventScroll: true }); tell(); });
  });
  folds(calm);

  const probe = document.createElement('canvas').getContext('webgl2'); if (!probe) return;
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  const back = document.createElement('div'); back.className = 'space'; back.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas'), dial = protractor(); back.append(canvas, dial.box); document.body.prepend(back);
  const small = Math.min(innerWidth, innerHeight) < 600, touch = matchMedia('(hover: none)').matches;
  let w; try { w = world(canvas, small); } catch { back.remove(); return; }
  root.classList.add('turning');

  const values = stops.map((s) => +s.dataset.stop), hand = { x: 0, y: 0, on: false, down: false }, lean = [0, 0], want = [0, 0];
  let u = calm ? 0 : -0.62, v = 0, base = 0, stop = 0, own = 0, frame = 0, before = 0, seen = true, wave = -1, inPlace = false, start = calm ? 0 : 1, grip = null;
  const valueOf = (i) => { const k = values[i]; return stops[i].classList.contains('case') && !opened.has(k) ? k - EARLY : k; };
  const read = () => {                                         // the place in the page decides where the object should be
    const mid = innerHeight / 2, at = stops.map((s) => { const r = s.getBoundingClientRect(); return r.top + r.height / 2 - mid; });
    let i = 0; while (i < at.length - 1 && at[i + 1] <= 0) i++;
    const f = i < at.length - 1 ? smooth((clamp(-at[i] / (at[i + 1] - at[i])) - 0.24) / 0.52) : 0;
    base = lerp(valueOf(i), i < at.length - 1 ? valueOf(i + 1) : 0, f); stop = f > 0.5 ? i + 1 : i;
    seen = [...document.querySelectorAll('.night')].some((s) => { const r = s.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
    back.style.visibility = seen ? '' : 'hidden';
  };
  const text = () => {
    const s = stops[stop], k = values[stop];
    if (s.classList.contains('case')) return opened.has(k) ? (innerWidth < 900 ? 'There it is. Read on below.' : 'There it is.') : touch ? 'Swipe it sideways until you see something' : 'Turn it until you see something';
    return stop === 0 ? (touch ? 'Swipe it sideways' : 'Turn it with the mouse') : '';
  };
  const tick = (now) => {
    frame = 0; const dt = Math.min(0.04, before ? (now - before) / 1000 : 0.016); before = now;
    const s = stops[stop], shut = s.classList.contains('case') && !opened.has(values[stop]);
    let goal = base + own; if (shut && !grip && !calm) goal += Math.sin(now / 1500) * 0.022;
    if (calm) { u = goal; v = 0; } else {
      start = Math.max(0, start - dt / 2.6); const pull = start > 0 ? 9 : 62, brake = start > 0 ? 5.4 : 13;
      for (let h = 0; h < 4; h++) { v += ((goal - u) * pull - v * brake) * dt / 4; u += v * dt / 4; }
    }
    if (!grip) own *= Math.exp(-dt * 5); if (Math.abs(own) < 0.0005) own = 0;
    if (grip && shut && Math.abs(u - values[stop]) < 0.035) { own = 0; grip = null; root.classList.remove('gripped'); hand.down = false; s.open(''); }
    const near = Math.abs(u - Math.round(u)); if (near < 0.012 && !inPlace) { inPlace = true; if (!calm) wave = 0; } else if (near > 0.05) inPlace = false;
    if (wave >= 0) { wave += dt; if (wave > 1.1) wave = -1; }
    for (const i of [0, 1]) lean[i] += (want[i] - lean[i]) * (1 - Math.exp(-dt * 5));
    const busy = w.draw(u, hand, wave, lean, dt); dial.set(u, text());
    if (seen && (busy || shut || grip || own || wave >= 0 || Math.abs(goal - u) > 0.0006 || Math.abs(v) > 0.002 || Math.abs(want[0] - lean[0]) + Math.abs(want[1] - lean[1]) > 0.0008)) go(); else before = 0;
  };
  const go = () => { if (seen && !document.hidden) frame ||= requestAnimationFrame(tick); };
  tell = () => { read(); go(); };

  addEventListener('scroll', tell, { passive: true });
  document.addEventListener('visibilitychange', () => { before = 0; go(); });
  new ResizeObserver(() => { w.size(); tell(); }).observe(canvas);
  new ResizeObserver(tell).observe(document.body);
  if (!calm) {
    const free = (e) => e.target.closest?.('.night') && !e.target.closest('a, button, h1, h2, h3, h4, p, .bar');
    addEventListener('pointermove', (e) => {
      if (grip && e.pointerId === grip.id) {
        own = clamp(grip.own + (e.clientX - grip.x) / (small ? 380 : 620), -0.42, 0.42); hand.x = e.clientX; hand.y = e.clientY; go(); return;
      }
      if (e.pointerType !== 'mouse') return;
      hand.on = !!e.target.closest?.('.night'); hand.x = e.clientX; hand.y = e.clientY;
      want[0] = (e.clientX / innerWidth - 0.5) * 0.05; want[1] = (e.clientY / innerHeight - 0.5) * 0.036; go();
    }, { passive: true });
    document.addEventListener('pointerleave', () => { hand.on = false; want[0] = want[1] = 0; go(); });
    addEventListener('pointerdown', (e) => {
      if (e.button || !free(e)) return;
      grip = { id: e.pointerId, x: e.clientX, own }; hand.x = e.clientX; hand.y = e.clientY; hand.on = hand.down = true; root.classList.add('gripped'); go();
    });
    const drop = (e) => { if (!grip || e.pointerId !== grip.id) return; grip = null; hand.down = false; if (e.pointerType !== 'mouse') hand.on = false; root.classList.remove('gripped'); go(); };
    addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.remove('turning'); back.remove(); seen = false; });
  w.size(); read(); go();
}

// "Do we fit?" is a standing card with two sides; it opens flat while you scroll to it
function folds(calm) {
  const card = document.querySelector('.boards'); if (!card || calm) return;
  let frame = 0;
  const run = () => { frame = 0; const r = card.getBoundingClientRect(); card.style.setProperty('--fold', (1 - smooth((innerHeight - r.top) / (innerHeight * 0.62 + r.height * 0.3))).toFixed(3)); };
  addEventListener('scroll', () => { frame ||= requestAnimationFrame(run); }, { passive: true }); addEventListener('resize', run); run();
}
