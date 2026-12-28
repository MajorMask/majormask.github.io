// Recruiter page: the table with the five models. One number, u, moves the camera: 0 all models, 1 to 5 one model each, 6 all again.
// Inside a project the page scroll moves the model through its three steps. Without WebGL or JavaScript the words tell everything.
import {
  WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, MeshStandardMaterial, Mesh, Group, CylinderGeometry, TorusGeometry,
  Color, Fog, PMREMGenerator, Vector3, PCFShadowMap,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MODELS, BRASS, GREEN, clamp, smooth, lerp, pawn } from './models.js';

const TURN = Math.PI * 2 / 5, RING = 4.7, FOV = 24, RAD = Math.PI / 180, END = MODELS.length + 1;

function world(canvas, box, names, small) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(), cam = new PerspectiveCamera(FOV, 1, 1, 90); scene.fog = new Fog('#1D4437', 20, 40);
  scene.add(new HemisphereLight('#fffaf0', '#3a6b59', 1.25));
  const lamp = new DirectionalLight('#fff1d8', 2.3); lamp.castShadow = true; lamp.shadow.mapSize.setScalar(small ? 1024 : 2048); lamp.shadow.normalBias = 0.025; lamp.shadow.radius = 4; scene.add(lamp, lamp.target);
  const pm = new PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.4; pm.dispose();

  const paint = (c, o) => new MeshStandardMaterial({ color: c, roughness: 0.6, ...o }), top = paint(GREEN), rim = paint(BRASS, { roughness: 0.32, metalness: 0.6 });
  const plate = new CylinderGeometry(2.12, 2.04, 0.2, 72), edge = new TorusGeometry(2.1, 0.022, 8, 96);
  const isles = MODELS.map((make, i) => {
    const g = new Group(), a = i * TURN; g.position.set(Math.sin(a) * RING, 0, Math.cos(a) * RING); g.rotation.y = a;
    const p = new Mesh(plate, top); p.position.y = -0.1; p.receiveShadow = true; const e = new Mesh(edge, rim); e.rotation.x = Math.PI / 2; e.position.y = -0.005; g.add(p, e); scene.add(g);
    const m = make(g), tags = m.labels.map(([text, x, y, z, step]) => { const el = document.createElement('span'); el.textContent = text; box.append(el); return { el, at: new Vector3(x, y, z), step }; });
    const name = document.createElement('span'); name.textContent = names[i]; name.className = 'name-tag'; box.append(name);
    return { g, m, tags, name, s: 3 };
  });
  const me = new Mesh(pawn(32), paint(BRASS, { roughness: 0.28, metalness: 0.55 })); me.castShadow = true; me.scale.setScalar(1.22); scene.add(me);
  const mine = document.createElement('span'); mine.textContent = 'Me'; mine.className = 'me-tag'; box.append(mine);
  const hub = new Mesh(new CylinderGeometry(0.62, 0.58, 0.16, 48), top); hub.position.y = -0.08; hub.receiveShadow = true; scene.add(hub);

  let W = 1, H = 1, cx = 0.7, cy = 0.5, one = 10, all = 30, tall = false;
  const v = new Vector3(), look = new Vector3(), hubAt = new Vector3(0, 0, 0), a = new Vector3(), b = new Vector3();
  const size = () => {
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; tall = W < 901 && W < H * 1.2;
    cx = tall ? 0.5 : 0.7; cy = tall ? (H < 720 ? 0.27 : 0.31) : 0.53;
    const w = tall ? W * 0.97 : W * 0.54, h = tall ? H * 0.42 : H * 0.8, dist = (wide, high) => Math.max(wide / w, high / h) * H / 2 / Math.tan(FOV / 2 * RAD);
    one = dist(4.5, 3.6); all = dist(14.6, 11);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.75 : 2)); renderer.setSize(W, H, false);
    cam.aspect = W / H;
  };
  // where the brass figure stands in model i at step s, in the room
  const stand = (i, s, out) => { if (i < 0 || i >= isles.length) return out.copy(hubAt); const [x, y, z] = isles[i].m.me(s); out.set(x, y, z).applyMatrix4(isles[i].g.matrixWorld); return out; };
  const tag = (el, p, show, low) => {
    if (show < 0.02) { if (el.style.opacity !== '0') el.style.opacity = '0'; return; }
    v.copy(p).project(cam); const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H, half = el.offsetWidth / 2 + 8;
    el.style.opacity = show.toFixed(2); el.style.transform = `translate(${clamp(x, half, W - half).toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, ${low ? '30%' : '-100%'})`;
  };

  const draw = (u, steps, yaw, nod, dt, snap) => {
    const i = Math.min(END - 1, Math.floor(clamp(u, 0, END))), t = u - i, far = Math.max(1 - u, u - (END - 1), 0), wide = smooth(far);
    let busy = false;
    const p = clamp(u - 1, 0, MODELS.length - 1), round = p * TURN + (u < 1 ? (u - 1) * 0.62 : u > END - 1 ? (u - END + 1) * 0.62 : 0) + yaw;
    isles.forEach((o, k) => {                                                // models that are not looked at sink out of sight
      const near = clamp(1.18 - Math.abs(u - k - 1) * 1.5), up = Math.max(smooth(near), smooth(clamp(far * 1.5 - 0.35)));
      const want = far > 0.5 ? 3 : steps[k], step = snap ? 99 : dt * (far > 0.5 || up < 0.05 ? 9 : 1.7), d = clamp(want - o.s, -step, step); o.s += d; if (d) busy = true;
      o.g.visible = up > 0.01; if (!o.g.visible) { o.tags.forEach((l) => tag(l.el, v, 0)); tag(o.name, v, 0); o.g.updateMatrixWorld(); return; }
      o.g.scale.setScalar(lerp(0.4, 1, up)); o.g.position.y = (up - 1) * 3.2;
      // from far away every model faces the visitor
      const turn = Math.atan2(Math.sin(round - k * TURN), Math.cos(round - k * TURN)); o.g.rotation.y = k * TURN + turn * wide * (Math.abs(turn) > 2.9 ? (Math.PI - Math.abs(turn)) / 0.2416 : 1); o.g.updateMatrixWorld(); o.m.draw(o.s); o.near = near;
    });
    hub.visible = wide > 0.05; hub.scale.setScalar(Math.max(wide, 0.01));

    // camera: round the table from model to model, a little back on the way
    const back = lerp(one, all, wide) + Math.sin(clamp(p % 1) * Math.PI) * one * 0.22, high = lerp(24, 41, wide) * RAD + nod;
    cam.setViewOffset(W, H, (0.5 - cx) * W, (0.5 - cy - (tall ? 0.065 * wide : 0)) * H, W, H);   // on a phone the menu covers the top
    look.set(Math.sin(p * TURN) * RING, 0.5, Math.cos(p * TURN) * RING).multiplyScalar(1 - wide); look.y = lerp(0.55, -0.3, wide);
    cam.position.set(look.x + Math.sin(round) * Math.cos(high) * back, look.y + Math.sin(high) * back, look.z + Math.cos(round) * Math.cos(high) * back); cam.lookAt(look); cam.near = Math.max(0.5, back - 12); cam.far = back + 16; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    scene.fog.near = back + 2.5; scene.fog.far = back + lerp(8, 22, wide);
    lamp.target.position.copy(look); lamp.target.updateMatrixWorld(); lamp.position.set(look.x + Math.sin(round - 0.75) * 7, 9, look.z + Math.cos(round - 0.75) * 7);
    const r = lerp(2.9, 8, wide), c = lamp.shadow.camera; if (Math.abs(c.right - r) > 0.02) { c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 24; c.updateProjectionMatrix(); }

    // the brass figure jumps from one model to the next
    stand(i - 1, i ? isles[i - 1].s : 0, a); stand(i, i < isles.length ? isles[i].s : 0, b);
    const j = clamp((t - 0.25) / 0.5), q = smooth(j); me.position.lerpVectors(a, b, q); me.position.y += Math.sin(j * Math.PI) * 1.5; me.rotation.set(0, round, 0);
    renderer.render(scene, cam);

    isles.forEach((o, k) => {
      if (!o.g.visible) return; const still = clamp(1 - Math.abs(u - k - 1) * 5) * (far > 0 ? clamp(1 - far * 5) : 1);
      o.tags.forEach((l) => tag(l.el, a.copy(l.at).applyMatrix4(o.g.matrixWorld), still * clamp(1 - Math.abs(o.s - l.step) * 3.2)));
      tag(o.name, a.set(0, 1.95, 0).applyMatrix4(o.g.matrixWorld), W < 560 || H < 480 ? 0 : clamp(far * 4 - 3));
    });
    tag(mine, a.set(me.position.x, me.position.y + 0.62, me.position.z), Math.max(clamp(far * 4 - 3), clamp(1 - Math.abs(u - 1) * 4) * clamp(1 - Math.abs(isles[0].s - 1) * 3)));
    return busy;
  };
  // which model lies under this point of the screen, seen from above the table
  const pick = (x, y) => { let best = -1, gap = Math.min(W * 0.1, 110); isles.forEach((o, i) => { v.set(0, 0.5, 0).applyMatrix4(o.g.matrixWorld).project(cam); const d = Math.hypot((v.x + 1) / 2 * W - x, (1 - v.y) / 2 * H - y); if (d < gap) { gap = d; best = i; } }); return best; };
  return { size, draw, pick };
}

export function table(calm) {
  const cases = [...document.querySelectorAll('.case')], root = document.documentElement, last = document.querySelector('.night.contact'); if (!cases.length || !last) return;
  folds(calm);
  const probe = document.createElement('canvas').getContext('webgl2'); if (!probe) return;
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  const back = document.createElement('div'); back.className = 'space'; back.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas'), tags = document.createElement('div'), hint = document.createElement('p'); tags.className = 'labels'; hint.className = 'turn-hint'; back.append(canvas, tags, hint); document.body.prepend(back);
  const small = Math.min(innerWidth, innerHeight) < 600, touch = matchMedia('(hover: none)').matches;
  let w; try { w = world(canvas, tags, cases.map((c) => c.dataset.name), small); } catch { back.remove(); return; }
  root.classList.add('turning');

  // the three steps of a project are buttons too: each one scrolls to its own place
  const HOLD = [0.06, 0.5, 0.94], steps = cases.map(() => 0), on = cases.map(() => -1), nights = [...document.querySelectorAll('.night')];
  const jump = (i, k) => { const r = cases[i].getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * HOLD[k], behavior: calm ? 'instant' : 'smooth' }); };
  const buttons = cases.map((c, i) => [...c.querySelectorAll('.steps h4')].map((h, k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = h.textContent; h.textContent = ''; h.append(b); b.addEventListener('click', () => jump(i, k)); return b; }));

  let u = 0, goal = 0, own = 0, spin = 0, nod = 0, wantNod = 0, lean = 0, wantLean = 0, frame = 0, before = 0, seen = true, grip = null, moved = false, drift = 0, fresh = true, life = 0;
  const read = () => {
    const H = innerHeight, come = (top) => smooth((0.92 * H - top) / (0.8 * H)); goal = 0;
    cases.forEach((c, i) => {
      const r = c.getBoundingClientRect(), a = clamp(-r.top / Math.max(1, r.height - H)); goal += come(r.top);
      steps[i] = r.top > H * 0.5 ? 0 : 1 + smooth((a - 0.24) / 0.12) + smooth((a - 0.64) / 0.12); if (calm) steps[i] = Math.round(steps[i]);
      const k = a < 0.3 ? 0 : a < 0.7 ? 1 : 2; if (on[i] !== k) { on[i] = k; [...c.querySelectorAll('.steps li')].forEach((li, n) => { li.classList.toggle('on', n === k); buttons[i][n].setAttribute('aria-current', n === k ? 'step' : 'false'); }); }
    });
    goal += come(last.getBoundingClientRect().top); if (calm) goal = Math.round(goal);
    seen = nights.some((s) => { const r = s.getBoundingClientRect(); return r.bottom > 0 && r.top < H; }); back.style.visibility = seen ? '' : 'hidden';
    const over = goal < 0.4; hint.textContent = over ? (touch ? 'Swipe sideways to turn, tap a model to go there' : 'Drag to turn, click a model to go there') : touch ? 'Swipe the model sideways' : 'Drag to turn the model'; hint.classList.toggle('quiet', moved && !over || goal > 1.3 || Math.abs(goal - Math.round(goal)) > 0.2);
  };
  const tick = (now) => {
    frame = 0; const dt = Math.min(0.05, before ? (now - before) / 1000 : 0.016); before = now;
    u = calm || fresh ? goal : lerp(u, goal, 1 - Math.exp(-dt * 7)); if (Math.abs(goal - u) < 0.0006) u = goal;
    if (!grip) own *= Math.exp(-dt * (goal < 0.4 ? 0.0 : 1.1)); if (Math.abs(own) < 0.001) own = 0;
    life += dt; const idle = !calm && !grip && goal < 0.05 && life < 14; if (idle) drift += dt * 0.09 * Math.min(1, (14 - life) / 2); if (u > 0.5) drift *= Math.exp(-dt * 4);
    const soft = calm ? 1 : 1 - Math.exp(-dt * 8); spin = lerp(spin, own, soft); nod = lerp(nod, wantNod, soft * 0.6); lean = lerp(lean, wantLean, soft * 0.6);
    const free = clamp(1 - u), yaw = spin + lean + drift * (u < 0.5 ? 1 : free * 2);
    const busy = w.draw(u, steps, yaw, nod, dt, calm || fresh); fresh = false;
    if (seen && (busy || idle || grip || u !== goal || (own && goal >= 0.4) || Math.abs(spin - own) > 0.001 || Math.abs(nod - wantNod) + Math.abs(lean - wantLean) > 0.0008 || (u > 0 && drift > 0.002 && u < 1))) go(); else before = 0;
  };
  const go = () => { if (seen && !document.hidden) frame ||= requestAnimationFrame(tick); };
  const tell = () => { read(); go(); };
  addEventListener('scroll', tell, { passive: true }); document.addEventListener('visibilitychange', () => { before = 0; go(); });
  new ResizeObserver(() => { w.size(); tell(); }).observe(canvas); new ResizeObserver(tell).observe(document.body);

  const free = (e) => e.target.closest?.('.night') && !e.target.closest('a, button, h1, h2, h3, h4, p, li li, .bar');
  addEventListener('pointermove', (e) => {
    if (grip && e.pointerId === grip.id) { const dx = e.clientX - grip.x; if (Math.abs(dx) > 6) moved = grip.far = true; own = goal < 0.4 ? grip.own - dx / 260 : clamp(grip.own - dx / 260, -1.1, 1.1); go(); return; }
    if (e.pointerType !== 'mouse') return;
    if (!calm) { wantLean = (0.5 - e.clientX / innerWidth) * 0.09; wantNod = (e.clientY / innerHeight - 0.5) * 0.05; go(); }
    if (goal < 0.05) document.querySelector('.opening').style.cursor = free(e) && w.pick(e.clientX, e.clientY) >= 0 ? 'pointer' : '';
  }, { passive: true });
  addEventListener('pointerdown', (e) => { if (e.button || !free(e)) return; grip = { id: e.pointerId, x: e.clientX, y: e.clientY, own, far: false }; root.classList.add('gripped'); go(); });
  const drop = (e) => { if (!grip || e.pointerId !== grip.id) return; const g = grip; grip = null; root.classList.remove('gripped'); go(); if (e.type === 'pointerup' && !g.far && Math.abs(e.clientY - g.y) < 8 && goal < 0.05) { const i = w.pick(e.clientX, e.clientY); if (i >= 0) jump(i, 0); } };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.remove('turning'); back.remove(); seen = false; });
  w.size(); read(); go();
}

// the card with two sides opens flat while you scroll to it
function folds(calm) {
  const card = document.querySelector('.boards'); if (!card || calm) return;
  let frame = 0;
  const run = () => { frame = 0; const r = card.getBoundingClientRect(); card.style.setProperty('--fold', (1 - smooth((innerHeight - r.top) / (innerHeight * 0.62 + r.height * 0.3))).toFixed(3)); };
  addEventListener('scroll', () => { frame ||= requestAnimationFrame(run); }, { passive: true }); addEventListener('resize', run); run();
}
