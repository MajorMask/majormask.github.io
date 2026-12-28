// The folding rule and the adoption curve. One number, the place in the story, moves everything. Scrolling, the slider, dragging and clicking all change that number.
import {
  WebGLRenderer, Scene, Color, PerspectiveCamera, HemisphereLight, DirectionalLight, MeshStandardMaterial, MeshLambertMaterial,
  Mesh, Group, Shape, ExtrudeGeometry, CylinderGeometry, LatheGeometry, BoxGeometry, InstancedMesh, Object3D, Raycaster, CanvasTexture,
  SRGBColorSpace, Vector2, Vector3, PCFShadowMap, BufferAttribute, MeshPhysicalMaterial, PMREMGenerator, ShadowMaterial, PlaneGeometry,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const SKY = '#EEF0EC', PAINT = '#234E40', PRINT = '#F3EAD8', TIP = '#C9A46A', ACCENT = '#2F6A56', PALE = '#C9CEC8';
const WORDS = ['Manan Aggarwal', 'Writing', 'Data', 'Radio', 'Hackathons', 'Machine vision', 'Carbon', 'Four countries', 'Case studies', ''];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- measurements ---------- */
const N = 10, LEN = 3.2, WID = 0.74, THK = 0.13;           // ten leaves, like a real two-metre rule
const SIG = 6, TOP = 9, GAP = 6.4, DEEP = 6;               // bell curve: one sigma, height, chasm, depth
const LEFT = -SIG - GAP, RIGHT = -SIG;                     // the two edges of the chasm in world x
const RULE_Z = 2.72;
const bell = (x) => TOP * Math.exp(-x * x / (2 * SIG * SIG));
const ground = (x) => {                                    // height of the way: curve, chord over the chasm, curve
  if (x <= LEFT) return bell(x + GAP);
  if (x >= RIGHT) return bell(x);
  return bell(-SIG);
};

const bellAt = (x) => (x <= LEFT + 1 ? bell(Math.min(x, LEFT + 0.3) + GAP) : x >= RIGHT ? bell(x) : bell(-SIG));

export function start(canvas, stage, panels, tags) {
  const small = Math.min(innerWidth, innerHeight) < 600;
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  scene.background = new Color(SKY);
  const cam = new PerspectiveCamera(26, 1, 1, 400);

  scene.add(new HemisphereLight('#ffffff', '#c4c9d0', 1.25));
  const sun = new DirectionalLight('#ffffff', 1.9);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 5;
  scene.add(sun, sun.target);
  // a studio around the scene, so lacquer and rivets have something to reflect
  const pm = new PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.3; pm.dispose();
  const floor = new Mesh(new PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new ShadowMaterial({ opacity: 0.2 }));
  floor.receiveShadow = true; scene.add(floor);

  const mat = (color, roughness = 0.85) => new MeshStandardMaterial({ color, roughness });

  /* ---------- the rule ---------- */
  const R = WID / 2;
  const leafShape = new Shape();
  leafShape.moveTo(0, -R); leafShape.lineTo(LEN, -R); leafShape.absarc(LEN, 0, R, -Math.PI / 2, Math.PI / 2, false);
  leafShape.lineTo(0, R); leafShape.absarc(0, 0, R, Math.PI / 2, Math.PI * 1.5, false);
  const leafGeo = new ExtrudeGeometry(leafShape, { depth: THK * 0.86 - 0.036, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelOffset: -0.018, bevelSegments: 3, curveSegments: 22 });
  const texture = printLeaves(small ? 1024 : 2048);
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const face = new MeshPhysicalMaterial({ map: texture, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.18 });
  const edges = [mat('#F6DEC6', 0.7), mat('#1A3D32', 0.55)];   // bare birch and paint, so the closed rule shows its layers
  const leaves = [];
  const rule = new Group();
  for (let i = 0; i < N; i++) {
    const g = leafGeo.clone(), p = g.attributes.position, uv = new Float32Array(p.count * 2);
    for (let k = 0; k < p.count; k++) {
      uv[k * 2] = (p.getX(k) + R) / (LEN + WID);
      uv[k * 2 + 1] = 1 - (i + 0.5 - p.getY(k) / WID * 0.96) / N;
    }
    g.setAttribute('uv', new BufferAttribute(uv, 2));
    const m = new Mesh(g, [face, edges[i % 2]]);
    m.castShadow = m.receiveShadow = true;
    leaves.push(m); rule.add(m);
  }
  const steel = new MeshStandardMaterial({ color: '#C2A06A', roughness: 0.3, metalness: 0.8, envMap: scene.environment, envMapIntensity: 0.9 });
  const rivets = new InstancedMesh(new CylinderGeometry(0.15, 0.17, 0.05, 20).rotateX(Math.PI / 2), steel, N - 1);
  rivets.castShadow = true; rivets.frustumCulled = false;
  rule.add(rivets);
  scene.add(rule);

  /* ---------- the curve ---------- */
  const front = mat('#C9CEC9', 0.95), top = mat('#E6E8E4', 0.9);
  const slab = (a, b, shift) => {
    const s = new Shape(), n = 180;
    s.moveTo(a + shift, -60);
    for (let i = 0; i <= n; i++) { const x = lerp(a, b, i / n); s.lineTo(x + shift, bell(x)); }
    s.lineTo(b + shift, -60);
    const m = new Mesh(new ExtrudeGeometry(s, { depth: DEEP, bevelEnabled: false }), [front, top]);
    m.position.z = -DEEP / 2; m.receiveShadow = true;
    scene.add(m);
  };
  slab(-70, -SIG, -GAP); slab(-SIG, 80, 0);

  /* ---------- 200 buyers, in the true proportions ---------- */
  const groups = [[5, -3 * SIG, -2 * SIG, -GAP], [27, -2 * SIG, -SIG, -GAP], [68, -SIG, 0, 0], [68, 0, SIG, 0], [32, SIG, 3 * SIG, 0]];
  const peg = new LatheGeometry([[0, 0], [0.19, 0], [0.19, 0.05], [0.085, 0.3], [0.075, 0.4], [0.12, 0.44], [0.158, 0.5], [0.17, 0.57], [0.158, 0.64], [0.12, 0.7], [0.06, 0.735], [0, 0.745]]
    .map(([x, y]) => new Vector2(x, y)), small ? 11 : 18);
  const spots = [];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [q, [n, a, b, shift]] of groups.entries()) {
    const rows = n < 10 ? 2 : n < 30 ? 4 : 6, cols = Math.ceil(n / rows);
    for (let i = 0; i < n; i++) {
      const c = Math.floor(i / rows), r = i % rows;
      const x = a + (b - a) * ((c + 0.5 + (rnd() - 0.5) * 0.45 + (r % 2) * 0.22) / (cols + 0.2));
      spots.push({ x: x + shift, y: bell(x), z: -2.55 + (r + 0.5) / rows * 3.25 + (rnd() - 0.5) * 0.18, group: q, jump: 0, big: 0 });
    }
  }
  const pegs = new InstancedMesh(peg, new MeshLambertMaterial(), spots.length);
  pegs.castShadow = true; pegs.frustumCulled = false;
  const pale = new Color(PALE), won = new Color(ACCENT), tint = new Color(), dummy = new Object3D();
  scene.add(pegs);

  /* ---------- the product ---------- */
  const product = new Group();
  const box = new Mesh(new BoxGeometry(1.15, 1.15, 1.15), mat('#22302A', 0.4));
  const band = new Mesh(new BoxGeometry(1.17, 0.24, 1.17), mat('#C9A46A', 0.45));
  box.castShadow = band.castShadow = true;
  product.add(box, band); scene.add(product);

  /* ---------- poses of the rule ---------- */
  const ZIG = 0.42;
  const zig = (i) => (i % 2 ? -ZIG : ZIG);
  const sky = { x: -23, y: 34 };                           // where the rule unfolds (higher up on a phone, out of the text)
  // where every joint lies when the rule follows the curve: walk along the way in steps of one leaf
  const lay = { joints: [], angles: [] };
  const seat = (x) => ground(x) + (x > RIGHT ? 0.16 * smooth((x - RIGHT) / 2) : 0);
  { let x = LEFT, y = ground(x);                           // backwards from the edge to find the first joint
    for (let i = 0; i < 7; i++) {
      let lo = x - LEN, hi = x;
      for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; Math.hypot(m - x, ground(m) - y) < LEN ? hi = m : lo = m; }
      x = (lo + hi) / 2; y = ground(x);
    }
    lay.joints.push([x, y]);
    for (let i = 0; i < N; i++) {
      let lo = x, hi = x + LEN;
      for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; Math.hypot(m - x, seat(m) - y) < LEN ? lo = m : hi = m; }
      const nx = (lo + hi) / 2, ny = seat(nx);
      lay.angles.push(Math.atan2(ny - y, nx - x)); x = nx; y = ny; lay.joints.push([x, y]);
    } }
  const ruleTop = (x) => {                                 // the upper edge of the rule at x
    const j = lay.joints;
    for (let i = 0; i < N; i++) if (x <= j[i + 1][0] || i === N - 1) { const t = (x - j[i][0]) / (j[i + 1][0] - j[i][0]); return { y: lerp(j[i][1], j[i + 1][1], t) + R + 0.06, a: lay.angles[i], z: RULE_Z - (i + clamp(t)) * THK }; }
  };

  const spot = new Vector3();
  const names = [[-2.45 * SIG - GAP, -2.4], [-1.45 * SIG - GAP, 1.2], [LEFT + GAP / 2, 3.1], [-0.5 * SIG, 5.4], [0.62 * SIG, 4.3], [2 * SIG, -0.9]];
  const joints = Array.from({ length: N + 1 }, () => ({ x: 0, y: 0, a: 0 }));
  function poseRule(open, down, heroTilt, high) {
    let a = 0, x = lerp(sky.x, lay.joints[0][0], down), y = lerp(high, lay.joints[0][1] + R + 0.06, down);
    for (let i = 0; i < N; i++) {
      if (i === 0) a = lerp(zig(0), 0.1, heroTilt);
      else { const d = zig(i) - zig(i - 1), o = smooth(open - (i - 1)); a += Math.PI - o * (Math.PI - d); }
      const own = smooth(clamp(down * 1.5 - i * 0.05));    // the near leaves settle first
      const now = lerp(a, lay.angles[i], own);
      const j = joints[i]; j.x = x; j.y = y; j.a = now;
      leaves[i].position.set(x, y, RULE_Z - i * THK); leaves[i].rotation.z = now;
      x += Math.cos(now) * LEN; y += Math.sin(now) * LEN;
      if (i < N - 1) { dummy.position.set(x, y, RULE_Z - i * THK + THK * 0.86 + 0.02); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); rivets.setMatrixAt(i, dummy.matrix); }
    }
    rivets.instanceMatrix.needsUpdate = true;
  }

  /* ---------- camera positions, one per panel ----------
     x,y: point looked at; w: visible width; sy: where that point sits on the screen (0 top, 1 bottom); az, el: angles in degrees */
  const mid = (i) => { let x = sky.x, y = 0; for (let k = 0; k < i; k++) { x += Math.cos(zig(k)) * LEN; y += Math.sin(zig(k)) * LEN; } return [x + Math.cos(zig(i)) * LEN / 2, y + Math.sin(zig(i)) * LEN / 2]; };
  const keys = panels.map((p, i) => {
    if (i === 0) return { x: sky.x + LEN / 2, y: 0, high: 1, w: [9.9, 5], sx: [0.755, 0.52], sy: [0.54, 0.69], az: -34, el: 24 };
    if (i <= 9) { const [x, y] = mid(i); return { x, y, high: 1, w: [8.4, 5.2], sx: [0.54, 0.5], sy: [0.36, 0.29], az: -7, el: 8 }; }
    const c = (x, w, sx, sy, az, el) => ({ x, y: ground(x), w, sx, sy, az, el });
    return [
      c(-2.5, [47, 40], [0.5, 0.52], [0.58, 0.62], -10, 13),            // whole market
      c(LEFT - 9.5, [15, 9.5], [0.62, 0.5], [0.74, 0.76], -20, 17),      // innovators
      c(LEFT - 3.6, [16, 10], [0.6, 0.5], [0.72, 0.74], -16, 17),        // early adopters
      c((LEFT + RIGHT) / 2, [17, 11], [0.6, 0.5], [0.66, 0.68], 8, 15),  // the chasm
      c((LEFT + RIGHT) / 2 + 0.6, [19, 12.5], [0.6, 0.5], [0.68, 0.7], -6, 13), // the rule lies across
      c(-3, [20, 13], [0.62, 0.5], [0.66, 0.7], -8, 16),                 // early majority
      c(0, [52, 41], [0.53, 0.55], [0.58, 0.62], -10, 14),                // the rest
    ][i - 10];
  });
  // where the product stands at each panel
  const ride = panels.map((p, i) => i <= 10 ? LEFT - 12.4 : [LEFT - 9, LEFT - 4.4, LEFT - 0.8, LEFT + 3.4, -1.2, 19][i - 11]);

  // the closed rule goes where the first text leaves room: beside it on a wide screen, between text and button on a phone
  function fitHero() {
    const box = stage.getBoundingClientRect(), hero = panels[0], r = document.createRange();
    const area = (el) => { r.selectNodeContents(el); const q = r.getBoundingClientRect(); return { right: q.right - box.left, top: q.top - box.top, bottom: q.bottom - box.top }; };
    const say = area(hero.querySelector('.say')), head = area(hero.querySelector('h1')), button = hero.querySelector('.button').getBoundingClientRect();
    const bar = document.querySelector('.bar').getBoundingClientRect().bottom - box.top, side = parseFloat(getComputedStyle(hero).insetInlineStart) || 20;
    const free = narrow ? { l: side, r: W - side, t: say.bottom + 14, b: button.top - box.top - 14 }
      : { l: Math.max(say.right, head.right) + W * 0.035, r: W - side * 0.8, t: bar + 8, b: H - 24 };
    const wide = Math.max(90, Math.min(free.r - free.l, (free.b - free.t) * 1.45, Math.max(860, W * 0.44)));
    const w = 4.1 * W / wide, high = wide / 1.8;
    const cx = (free.l + free.r) / 2, cy = (free.t + free.b) / 2;
    stage.style.setProperty('--drop', `${Math.round(wide * 0.31)}px`);
    Object.assign(keys[0], { fit: true, w, sx: (cx + 0.09 * wide) / W, sy: (cy + 0.12 * high) / H });
  }

  let W = 0, H = 0, narrow = false;
  function size() {
    W = stage.clientWidth; H = stage.clientHeight; narrow = W / H < 0.9; sky.y = narrow ? 66 : 34;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.75 : 2));
    renderer.setSize(W, H, false);
    cam.aspect = W / H;
    fitHero();
  }

  const mix = (k, a, b, t) => { const v = (o) => Array.isArray(o[k]) ? o[k][narrow ? 1 : 0] : o[k]; return lerp(v(a), v(b), t); };

  // figures that were touched jump; everything else only moves with the story
  const JUMP = 900; let lively = 0, bought = 0, boxAt = null;
  const poke = (k, wait = 0, big = 1) => { spots[k].jump = performance.now() + wait; spots[k].big = big; lively = Math.max(lively, spots[k].jump + JUMP); };
  const cheer = (q) => spots.forEach((s, k) => { if (s.group === q) poke(k, (s.x - groups[q][1] - groups[q][3]) * 45, 0.8); });
  const ray = new Raycaster(), aim = new Vector2();
  // what lies under the mouse or finger
  function pick(cx, cy, reach = 34) {
    const r = canvas.getBoundingClientRect(), px = cx - r.left, py = cy - r.top;
    if (product.visible && boxAt && Math.hypot(px - boxAt.x, py - boxAt.y) < Math.max(reach, boxAt.r)) return { kind: 'box' };
    aim.set(px / W * 2 - 1, 1 - py / H * 2); ray.setFromCamera(aim, cam);
    if (pegs.visible) { const h = ray.intersectObject(pegs)[0]; if (h) return { kind: 'buyer', k: h.instanceId, group: spots[h.instanceId].group, yes: spots[h.instanceId].yes > 0.5 }; }
    const h = ray.intersectObjects(leaves)[0]; return h ? { kind: 'piece', i: leaves.indexOf(h.object) } : null;
  }
  const headOf = (k) => { const s = spots[k]; spot.set(s.x, s.y + 1.0, s.z).project(cam); return { x: (spot.x + 1) / 2 * W, y: (1 - spot.y) / 2 * H }; };

  const hint = stage.querySelector('.hint');
  function draw(u, hand = 0, turn = 0, nod = 0) {
    const last = panels.length - 1; u = clamp(u || 0, 0, last);
    const i = Math.min(last - 1, Math.floor(u)), f = smooth((u - i - 0.2) / 0.6), a = keys[i], b = keys[i + 1];
    const at = i + f;                                       // eased position, rests on every panel
    // a wide window shows more air, not a giant rule
    const wide = narrow ? clamp((W / H) / 0.46, 1, 1.5) : clamp((W / H) / 1.6, 0.8, 1.5);
    const wideOf = (o) => (Array.isArray(o.w) ? o.w[narrow ? 1 : 0] : o.w) * (o.fit ? 1 : wide);
    const w = lerp(wideOf(a), wideOf(b), f), free = 1 - smooth(at), az = (mix('az', a, b, f) + turn * 16 * free) * Math.PI / 180, el = (mix('el', a, b, f) + nod * 9 * free) * Math.PI / 180;
    const x = mix('x', a, b, f), y = lerp(a.y + (a.high ? sky.y : 0), b.y + (b.high ? sky.y : 0), f), dist = w / cam.aspect / (2 * Math.tan(cam.fov * Math.PI / 360));
    cam.position.set(x + Math.sin(az) * Math.cos(el) * dist, y + Math.sin(el) * dist, RULE_Z + Math.cos(az) * Math.cos(el) * dist);
    cam.lookAt(x, y, RULE_Z);
    cam.near = Math.max(0.5, dist - 40); cam.far = dist + 90;
    cam.setViewOffset(W, H, (0.5 - mix('sx', a, b, f)) * W, (0.5 - mix('sy', a, b, f)) * H, W, H);

    floor.position.set(sky.x, sky.y - 1.15, 0); floor.material.opacity = 0.15 * free; floor.visible = free > 0.01;

    const down = clamp((at - 13) / 1);
    poseRule(clamp(Math.max(at, (0.17 + 0.13 * hand) * (1 - at)), 0, 9), down, 1 - smooth(at), at < 11.9 ? sky.y : narrow ? 25 : 15.5); // while out of sight it moves close

    // product: on the ground first, lifted when the rule slides under it, then along the upper edge
    const go = i === 13 ? smooth((f - 0.62) / 0.38) : f;     // it waits until the rule has arrived
    const px = lerp(ride[i], ride[i + 1], go), end = lay.joints[N][0];
    const on = smooth((down - 0.35) / 0.25) * (1 - smooth((px - end + 0.5) / 1.4)), g = ruleTop(Math.min(px, end));
    const slope = Math.atan2(bellAt(px + 0.5) - bellAt(px - 0.5), 1);
    const tilt = lerp(slope, g.a, on), base = lerp(bellAt(px), g.y + R / Math.cos(g.a), on);
    product.position.set(px - Math.sin(tilt) * 0.6, base + Math.cos(tilt) * 0.6, lerp(RULE_Z - 0.35, g.z + 0.05, on));
    product.rotation.set(0, 0, tilt);
    product.visible = at > 9.4;

    // buyers behind the product have said yes
    const clock = performance.now(); bought = 0;
    for (let k = 0; k < spots.length; k++) {
      const s = spots[k], yes = smooth((px - s.x + 0.3) / 1.2), t = clamp((clock - s.jump) / JUMP), up = s.jump && t > 0 && t < 1 ? Math.abs(Math.sin(t * Math.PI * 2)) * (1 - t) * s.big : 0, hop = Math.sin(yes * Math.PI) * 0.35 + up * 1.5;
      s.yes = yes; if (yes > 0.5) bought++;
      dummy.position.set(s.x, s.y - 0.03 + hop, s.z); dummy.rotation.set(0, 0, up ? Math.sin(t * 19) * 0.35 * (1 - t) * s.big : 0); dummy.scale.set(1.15 - up * 0.2, 1.15 + up * 0.5, 1.15 - up * 0.2); dummy.updateMatrix();
      pegs.setMatrixAt(k, dummy.matrix); pegs.setColorAt(k, tint.copy(pale).lerp(won, yes));
    }
    pegs.instanceMatrix.needsUpdate = true; pegs.instanceColor.needsUpdate = true;
    pegs.visible = at > 9.2;

    // the shadow camera only covers what is on screen
    const half = clamp(w * 0.75, 6, 34), sc = sun.shadow.camera;
    sun.target.position.set(x, y, 0); sun.position.set(x - 14, y + 30, 26);
    sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.near = 1; sc.far = 90; sc.updateProjectionMatrix();
    renderer.render(scene, cam);

    if (product.visible) { spot.copy(product.position).project(cam); boxAt = { x: (spot.x + 1) / 2 * W, y: (1 - spot.y) / 2 * H, r: 0.95 * W / w }; }

    // the glass label hangs from the first joint while the rule is closed
    if (hint) {
      hint.style.opacity = narrow ? 0 : clamp(1 - at * 5);
      if (!narrow && at < 0.2) { spot.set(joints[1].x, joints[1].y, RULE_Z + THK).project(cam); hint.style.transform = `translate(${((spot.x + 1) / 2 * W).toFixed(1)}px, ${((1 - spot.y) / 2 * H).toFixed(1)}px)`; }
    }

    // names of the groups: real text, laid over the front of the curve
    const see = smooth((at - 9.6) / 0.4);
    tags.style.opacity = see; tags.style.visibility = see ? 'visible' : 'hidden';
    if (see) [...tags.children].forEach((t, k) => {
      const [tx, ty] = names[k]; spot.set(tx, ty, DEEP / 2).project(cam);
      const px = (spot.x + 1) / 2 * W, py = (1 - spot.y) / 2 * H, pad = narrow ? 34 : 70;
      const tight = narrow && W / w * GAP < 70;                // on a phone the gap is too narrow for its name
      if (tight && k === 2) { t.style.opacity = 0; t.style.visibility = 'hidden'; return; }
      t.style.opacity = px > pad && px < W - pad && py < H - 110 ? 1 : 0; t.style.visibility = t.style.opacity === '1' ? 'visible' : 'hidden';
      t.style.transform = `translate(${(px - (tight && k === 1 ? 12 : 0)).toFixed(1)}px, ${py.toFixed(1)}px) translateX(-50%)`;
    });
  }

  /* ---------- printed faces, one picture for all ten leaves ---------- */
  function printLeaves(w) {
    const h = w / ((LEN + WID) / WID), c = document.createElement('canvas');
    c.width = w; c.height = Math.round(h * N);
    const q = c.getContext('2d'), un = w / (LEN + WID), x0 = un * WID / 2;
    q.fillStyle = PAINT; q.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < N; i++) {
      q.save(); q.translate(0, i * h);
      const e = h * 0.02, step = un * LEN / 20;             // twenty centimetres on every leaf, numbered through
      q.fillStyle = TIP;
      if (i === 0) q.fillRect(0, 0, x0 * 0.62, h);
      if (i === N - 1) q.fillRect(w - x0 * 0.62, 0, x0 * 0.62, h);
      q.fillStyle = PRINT;
      for (let k = 1; k < 100; k++) {
        const x = x0 + step * k / 5, big = k % 5 === 0, half = false;
        q.fillRect(x - (big ? 1.4 : 0.8) * w / 2048, e, (big ? 2.8 : 1.6) * w / 2048, h * (big ? 0.2 : 0.11));
      }
      q.textAlign = 'center'; q.textBaseline = 'alphabetic'; q.font = `500 ${h * 0.115}px "Host Grotesk"`;
      for (let k = 2; k < 20; k += 2) q.fillText(String(i * 20 + k), x0 + step * k, h * 0.35);
      q.font = `500 ${h * 0.4}px "Host Grotesk"`;
      const room = w - x0 * 4.4, wide = q.measureText(WORDS[i]).width;
      if (wide > room) q.font = `500 ${h * 0.4 * room / wide}px "Host Grotesk"`;
      q.fillText(WORDS[i], w / 2, h * 0.81);
      q.restore();
    }
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
  }

  size(); draw(0);
  return { draw, size, pick, poke, cheer, headOf, busy: () => performance.now() < lively, bought: () => bought };
}
