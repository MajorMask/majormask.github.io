// Recruiter page: five small models on one table, one per project. Each tells the same three steps: the situation, what Manan did, the result.
// s moves a model: 0 before, 1 the situation, 2 the work, 3 the result. The brass figure is always Manan.
import {
  Group, Mesh, InstancedMesh, MeshStandardMaterial, Color, Matrix4, Quaternion, Euler, Vector3, Vector2,
  LatheGeometry, SphereGeometry, CylinderGeometry, TorusGeometry, ConeGeometry, DynamicDrawUsage,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const CREAM = '#F3EAD8', BRASS = '#D2A862', LEAF = '#8FBCA6', DEEP = '#1B4335', GREEN = '#3C7A64', COAL = '#5E655F', ROSE = '#D98E73';
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
const pop = (t) => { t = clamp(t) - 1; return 1 + 2.4 * t * t * t + 1.4 * t * t; };
const from = (s, a) => smooth(s - a);                                    // 0 until stage a, 1 one stage later
const row = (s, a, i, n) => clamp((s - a) * 1.7 - i / n * 0.7);          // the same, one after another

const M = new Matrix4(), P = new Vector3(), Q = new Quaternion(), E = new Euler(), S = new Vector3();
const box = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
export const pawn = (n = 18) => new LatheGeometry([[0, 0], [.42, 0], [.42, .1], [.2, .65], [.17, .85], [.28, .92], [.36, 1.05], [.39, 1.22], [.36, 1.38], [.26, 1.52], [.12, 1.6], [0, 1.62]].map(([x, y]) => new Vector2(x * 0.27, y * 0.27)), n);
const matte = () => new MeshStandardMaterial({ roughness: 0.55, metalness: 0.05 });

function kit(g) {
  // many equal things in one go: set(i, x, y, z, size, turn, tip)
  const pool = (geo, n, colour, mat = matte()) => {
    const m = new InstancedMesh(geo, mat, n), c = new Color(); m.instanceMatrix.setUsage(DynamicDrawUsage); m.frustumCulled = false; m.castShadow = m.receiveShadow = true;
    for (let i = 0; i < n; i++) m.setColorAt(i, c.set(Array.isArray(colour) ? colour[i % colour.length] : colour)); g.add(m);
    return {
      set: (i, x, y, z, s = 1, ry = 0, rz = 0, rx = 0) => { const k = Math.max(s, 0.0001); M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(k, k, k)); m.setMatrixAt(i, M); m.instanceMatrix.needsUpdate = true; },
      paint: (i, a, b, t) => { m.setColorAt(i, c.set(a).lerp(tmp.set(b), t)); m.instanceColor.needsUpdate = true; },
    };
  };
  const one = (geo, colour, x = 0, y = 0, z = 0, ry = 0, rz = 0, rx = 0, parent = g) => { const m = new Mesh(geo, Object.assign(matte(), { color: new Color(colour) })); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const people = (n, colour) => pool(pawn(), n, colour);
  // a speech bubble that can grow out of its tip
  const bubble = (colour) => { const b = new Group(); one(box(.5, .32, .1, .09), colour, 0, .3, 0, 0, 0, 0, b); one(new ConeGeometry(.07, .16, 4), colour, 0, .1, 0, 0, Math.PI, 0, b); for (const i of [-1, 0, 1]) one(new SphereGeometry(.03, 10, 8), DEEP, i * .12, .3, .055, 0, 0, 0, b); g.add(b); return b; };
  return { pool, one, people, bubble };
}
const tmp = new Color();
const size = (o, k) => { o.scale.setScalar(Math.max(k, 0.0001)); o.visible = k > 0.002; };
const path = (s, ...p) => { const i = Math.min(p.length - 2, Math.floor(clamp(s, 0, p.length - 1))), t = smooth(s - i); return p[i].map((v, k) => lerp(v, p[i + 1][k], t)); };

/* 1. Hoitovirta: the clock moves from the referral to the first call, and everybody gets a nurse */
function care(g) {
  const { pool, one, people } = kit(g);
  const early = one(box(1.5, .05, .62), DEEP, -.9, .03, .35); one(box(1.6, .05, .62), CREAM, .72, .03, .35);
  one(box(.34, .6, .07, .05), CREAM, -1.5, .32, -.42, .25); one(box(.26, .46, .02, .02), DEEP, -1.492, .33, -.378, .25);
  for (const z of [.0, .7]) one(box(.07, .72, .07), LEAF, -.1, .36, z); one(box(.09, .09, .86), LEAF, -.1, .74, .35);
  one(box(.62, .62, .5, .04), CREAM, 1.45, .31, -.42, -.2); one(box(.7, .07, .58), LEAF, 1.45, .65, -.42, -.2); one(box(.07, .26, .03, .01), ROSE, 1.40, .36, -.155, -.2); one(box(.26, .07, .03, .01), ROSE, 1.40, .36, -.155, -.2);
  const clock = new Group(); g.add(clock); one(new CylinderGeometry(.035, .035, .7, 10), BRASS, 0, .35, 0, 0, 0, 0, clock); one(new CylinderGeometry(.34, .34, .1, 36), BRASS, 0, .95, 0, 0, 0, Math.PI / 2, clock); one(new CylinderGeometry(.285, .285, .02, 36), CREAM, 0, .95, .055, 0, 0, Math.PI / 2, clock);
  const hands = [[.03, .2], [.025, .26]].map(([w, h]) => { const p = new Group(); p.position.set(0, .95, .075); one(box(w, h, .015, .005), DEEP, 0, h / 2 - .02, 0, 0, 0, 0, p); clock.add(p); return p; });
  const sick = people(5, CREAM), nurse = people(5, GREEN), plate = pool(box(.3, .4, .03, .02), 7, CREAM), dot = pool(box(.18, .05, .02, .008), 7, BRASS);
  return {
    me: (s) => path(s, [-.3, 0, 1.25], [-.3, 0, 1.25], [-1.35, 0, 1.2], [.35, 0, 1.3]),
    draw: (s) => {
      const move = from(s, 1), go = from(s, 2);
      clock.position.set(lerp(.12, -1.08, move), Math.sin(move * Math.PI) * .35, -.42); hands[0].rotation.z = -s * 1.1 - .4; hands[1].rotation.z = -s * 5.2;
      early.material.color.set(DEEP).lerp(tmp.set(CREAM), move);
      for (let i = 0; i < 5; i++) {
        const inn = row(s, 0, i, 5), x = lerp(-1.5 + i * .27, .2 + i * .27, smooth(row(s, 2, 4 - i, 5))), hop = Math.abs(Math.sin(go * 9 + i)) * .05 * Math.sin(go * Math.PI);
        sick.set(i, x, .055 + hop, .24, pop(inn)); nurse.set(i, x + .13, .055 + hop, .5, pop(row(s, 1.15, i, 5)));
        }
      for (let i = 0; i < 7; i++) { const k = pop(row(s, 2, i, 7)), a = (i - 3) * .2; plate.set(i, Math.sin(a) * 2.1, .95 * k + .25, -1.0 - Math.cos(a) * .25, k, -a * .4, 0, -.12); dot.set(i, Math.sin(a) * 2.1, .95 * k + .33, -.975 - Math.cos(a) * .25, k, -a * .4, 0, -.12); }
    },
    labels: [['Nobody measures this wait', -.95, .72, .35, 1], ['The clock starts here', .12, 1.42, -.42, 1], ['Now it starts at the first call', -.95, 1.42, -.42, 2], ['One named nurse each', .0, .0, .95, 2], ['7 screens, one shared record', 0, 1.62, -1.2, 3]],
  };
}

/* 2. The thesis: the same job on two power grids. 1 ball against 33 balls, counted */
function cloud(g) {
  const { pool, one } = kit(g);
  const tray = new Group(); g.add(tray); const t = kit(tray); t.one(box(1.95, .06, .8), DEEP, 0, .04, 0); const jobs = t.pool(box(.12, .12, .12, .02), 44, [CREAM, CREAM, LEAF]);   // large in front first, then it makes room
  const sites = [-1, 1].map((d) => { const s = new Group(); s.position.set(d * 1.0, 0, .3); g.add(s); one(box(1.45, .06, 1.5), d < 0 ? LEAF : COAL, 0, .03, 0, 0, 0, 0, s); one(box(.3, .42, .3, .03), CREAM, d * -.38, .27, -.42, 0, 0, 0, s); for (const y of [.18, .28, .38]) one(box(.2, .025, .02, .005), DEEP, d * -.38, y, -.268, 0, 0, 0, s); return s; });
  one(new CylinderGeometry(.025, .045, 1.25, 12), CREAM, -.3, .68, -.45, 0, 0, 0, sites[0]); const rotor = new Group(); rotor.position.set(-.3, 1.3, -.39); sites[0].add(rotor); one(new SphereGeometry(.05, 12, 10), BRASS, 0, 0, 0, 0, 0, 0, rotor);
  for (let i = 0; i < 3; i++) { const b = new Group(); b.rotation.z = i * 2.0944; one(box(.06, .5, .02, .01), CREAM, 0, .27, 0, 0, 0, 0, b); rotor.add(b); }
  for (const x of [.12, .42]) one(new CylinderGeometry(.085, .13, .95, 18), CREAM, x, .53, -.45, 0, 0, 0, sites[1]); for (const x of [.12, .42]) one(new CylinderGeometry(.092, .097, .1, 18), ROSE, x, .93, -.45, 0, 0, 0, sites[1]);
  const ball = pool(new SphereGeometry(.105, 16, 12), 34, COAL), pile = [];
  for (const [c, r, y] of [[5, 4, 0], [4, 3, 1], [1, 1, 2]]) for (let i = 0; i < c; i++) for (let j = 0; j < r; j++) pile.push([(i - (c - 1) / 2) * .215, .165 + y * .165, (j - (r - 1) / 2) * .215]);
  for (let i = 0; i < 34; i++) ball.paint(i, ROSE, ROSE, 0);
  return {
    me: (s) => path(s, [-1.2, 0, 1.25], [-1.2, 0, 1.25], [0, 0, .5], [0, 0, 1.35]),
    draw: (s) => {
      for (let i = 0; i < 44; i++) jobs.set(i, (i % 11 - 5) * .168, .135, ((i / 11 | 0) - 1.5) * .17, pop(row(s, 0, i, 44)));
      const away = from(s, 1); tray.position.z = lerp(.1, -1.05, away); tray.scale.setScalar(lerp(1.75, 1, away));
      size(sites[0], pop(row(s, 1, 0, 3))); size(sites[1], pop(row(s, 1, 1, 3))); rotor.rotation.z = s * 3.2;
      const f = (i, k, x, y, z, X) => { const t = smooth(k); ball.set(i, lerp(X, x, t), lerp(1.05, y, t) + Math.sin(t * Math.PI) * .5, lerp(-.15, z, t), k > 0 ? Math.min(1, k * 4) : 0); };
      f(0, row(s, 2, 6, 34), -1.0, .165, .72, -1.3); pile.forEach((p, i) => f(i + 1, row(s, 2, i, 34), 1.0 + p[0], p[1], .68 + p[2], i % 2 ? 1.12 : 1.42));
    },
    labels: [['44 online services', 0, .75, -.35, 1], ['Cleaner electricity', -1.0, 1.85, -.1, 2], ['Dirtier electricity', 1.0, 1.35, -.1, 2], ['1', -1.0, .5, .72, 3], ['Up to 33 times as much', 1.0, 1.3, .3, 3]],
  };
}

/* 3. The debate weekend: a grant of 5,000 (five coins), 52 registrations (52 cards), about 20 people */
function debate(g) {
  const { pool, one, people, bubble } = kit(g);
  for (const d of [-1, 1]) { one(box(.42, .5, .26, .03), d < 0 ? CREAM : LEAF, d * .42, .26, -.15, d * -.5); one(box(.5, .05, .34, .02), BRASS, d * .42, .53, -.15, d * -.5); }
  const stool = pool(box(.2, .13, .2, .03), 20, DEEP), who = people(20, CREAM), card = pool(box(.12, .15, .02, .01), 52, CREAM), coin = pool(new CylinderGeometry(.2, .2, .065, 28), 5, BRASS, new MeshStandardMaterial({ roughness: .3, metalness: .65 }));
  const wall = one(box(1.95, .92, .05, .03), DEEP, 0, .72, -1.25), talk = [bubble(CREAM), bubble(LEAF)]; talk[0].position.set(-.46, .98, -.15); talk[1].position.set(.46, .98, -.15);
  const seat = (i) => { const d = i < 10 ? -1 : 1, k = i % 10, c = k / 5 | 0; return [d * (1.0 + c * .36 - Math.abs(k % 5 - 2) * .05), (k % 5) * .33 - .45 + .08]; };
  for (let i = 0; i < 20; i++) who.paint(i, i < 10 ? CREAM : LEAF, CREAM, 0);
  return {
    me: (s) => path(s, [0, 0, .7], [0, 0, .7], [-.25, 0, 1.25], [0, 0, -.55]),
    draw: (s) => {
      for (let i = 0; i < 20; i++) { const [x, z] = seat(i), k = row(s, 2, (i * 7) % 20, 20), t = smooth(k); stool.set(i, x, .075, z, pop(row(s, 0, i, 20)), x < 0 ? .3 : -.3); who.set(i, lerp(x * .55, x, t), .14 + Math.sin(t * Math.PI) * .25, lerp(1.7, z, t), pop(k)); }
      size(wall, pop(row(s, 1, 0, 4)));
      for (let i = 0; i < 52; i++) { card.set(i, (i % 13 - 6) * .143, .72 + (1.5 - (i / 13 | 0)) * .205, -1.21, pop(row(s, 1.12, i, 52))); card.paint(i, CREAM, BRASS, (i * 11) % 52 < 20 ? smooth(row(s, 2, (i * 11) % 52, 20)) : 0); }
      for (let i = 0; i < 5; i++) { const k = row(s, 1, i, 5); coin.set(i, .28, .045 + i * .07 + (1 - smooth(k)) * .9, 1.2, k > 0 ? 1 : 0); }
      talk.forEach((b, i) => size(b, pop(row(s, 2, 2 + i, 4))));
    },
    labels: [['One organiser, no budget yet', 0, .62, .7, 1], ['52 registrations', 0, 1.38, -1.2, 2], ['5,000 euro grant', .42, .55, 1.2, 2], ['About 20 people debate their ideas', 0, 1.62, -.15, 3]],
  };
}

/* 4. The wholesaler: gaps in the shelf, found early, filled with something that fits */
function shelf(g) {
  const { pool, one, people } = kit(g);
  for (let r = 0; r < 3; r++) one(box(2.3, .05, .5, .015), LEAF, -.2, .14 + r * .56, -.75); for (const x of [-1.36, .96]) for (const z of [-.98, -.52]) one(box(.05, 1.75, .05, .015), LEAF, x, .88, z);
  one(box(.62, .42, .95, .04), CREAM, 1.35, .22, .55); for (const z of [.35, .75]) one(new CylinderGeometry(.13, .13, .03, 24), DEEP, 1.35, .44, z); one(new CylinderGeometry(.12, .1, .13, 20), COAL, 1.35, .51, .35);
  const cook = people(1, CREAM); const hat = one(new CylinderGeometry(.105, .08, .12, 16), '#FFFFFF', .85, .49, .55); cook.set(0, .85, 0, .55);
  const gap = [2, 5, 8], crate = pool(box(.44, .38, .4, .035), 12, [CREAM, BRASS, CREAM, LEAF]), swap = pool(box(.44, .38, .4, .035), 3, ROSE), mark = pool(new SphereGeometry(.075, 16, 12), 3, BRASS), pin = pool(new TorusGeometry(.2, .022, 8, 28), 3, BRASS), sheet = pool(box(.3, .02, .4, .006), 12, '#FFFFFF');
  const place = (i) => [-1.07 + (i % 4) * .58, .36 + (i / 4 | 0) * .56, -.75];
  return {
    me: (s) => path(s, [-.1, 0, .75], [-.1, 0, .75], [-.75, 0, .75], [.15, 0, .5]),
    draw: (s) => {
      hat.scale.setScalar(1);
      for (let i = 0; i < 12; i++) { const [x, y, z] = place(i), lost = gap.includes(i) ? smooth(row(s, 0, gap.indexOf(i), 3)) : 0; crate.set(i, x, y - lost * .12, z + lost * .8, 1 - lost); }
      gap.forEach((c, i) => {
        const [x, y, z] = place(c), a = pop(row(s, 1.25, i, 3)), b = smooth(row(s, 2, i, 3)), gone = 1 - smooth(row(s, 2.02, i, 3));
        pin.set(i, x, y, z + .2, a * gone); mark.set(i, x, y, z + .2, a * gone);
        swap.set(i, lerp(1.2, x, b), lerp(.65, y, b) + Math.sin(b * Math.PI) * .45, lerp(.4, z, b), b > 0 ? Math.min(1, b * 5) : 0, (1 - b) * 1.2);
      });
      for (let i = 0; i < 12; i++) { const k = pop(row(s, 1, i, 12)); sheet.set(i, -1.35 + Math.sin(i * 2.3) * .02, .02 + i * .026 + (1 - Math.min(1, k)) * .7, .75, k, Math.sin(i * 5) * .09); }
    },
    labels: [['Missing from the delivery', .1, 1.42, -.5, 1], ['One year of orders', -1.35, .62, .75, 2], ['Found before delivery day', .35, 1.95, -.6, 2], ['A replacement for each', .1, 1.95, -.6, 3], ['The kitchen can cook', 1.2, .85, .55, 3]],
  };
}

/* 5. The campus bar: it grew, the guests left, and nobody had asked why */
function bar(g) {
  const { pool, one, people, bubble } = kit(g);
  one(box(3.1, .05, 2.3, .02), '#C7A77A', 0, .03, 0); one(box(3.1, .8, .06, .02), DEEP, 0, .42, -1.15); one(box(.06, .8, 2.3, .02), DEEP, -1.55, .42, 0);
  one(box(.85, .16, .8, .03), LEAF, -1.05, .13, -.68); one(new CylinderGeometry(.014, .014, .42, 8), CREAM, -1.0, .42, -.55); one(new SphereGeometry(.045, 12, 10), BRASS, -1.0, .65, -.55);
  one(box(.3, .4, 1.5, .03), CREAM, .95, .25, -.3); one(box(.38, .05, 1.58, .02), BRASS, .95, .47, -.3); const bottle = pool(new CylinderGeometry(.035, .045, .2, 12), 7, [GREEN, ROSE, CREAM]); for (let i = 0; i < 7; i++) bottle.set(i, .98, .59, -.95 + i * .1);
  const table = pool(new CylinderGeometry(.17, .17, .03, 24), 4, CREAM), leg = pool(new CylinderGeometry(.02, .06, .27, 10), 4, CREAM); [[-.7, .45], [0, .15], [-.05, .8], [-.3, -.4]].forEach(([x, z], i) => { table.set(i, x, .33, z); leg.set(i, x, .18, z); });
  const guest = people(26, [CREAM, LEAF, CREAM, ROSE]), staff = people(3, GREEN), says = [0, 1, 2].map(() => bubble(CREAM)); says.forEach((b, i) => b.position.set(1.3, .5, -.85 + i * .5));
  const stay = [4, 11, 17], prize = one(box(.5, .3, .3, .03), CREAM, .55, .2, .85);
  const page = new Group(); page.position.set(-.05, .05, -.35); g.add(page); one(box(.95, 1.25, .04, .02), '#FFFFFF', 0, .7, 0, 0, 0, 0, page); one(box(.72, .1, .02, .01), DEEP, 0, 1.17, .025, 0, 0, 0, page); one(box(.72, .32, .02, .01), LEAF, 0, .9, .025, 0, 0, 0, page); for (let i = 0; i < 5; i++) one(box(i === 4 ? .45 : .72, .035, .02, .008), COAL, i === 4 ? -.135 : 0, .64 - i * .09, .025, 0, 0, 0, page);
  const spot = (i) => [-1.25 + (i % 7) * .3 + Math.sin(i * 9) * .06, -.15 + (i / 7 | 0) * .3 + Math.cos(i * 5) * .06];
  return {
    me: (s) => path(s, [-.6, .05, 1.0], [-.6, .05, 1.0], [.6, .05, -.3], [.1, .05, .35]),
    draw: (s) => {
      for (let i = 0; i < 26; i++) { const [x, z] = spot(i), k = stay.includes(i) ? 0 : row(s, 0, (i * 5) % 26, 26), t = smooth(k); guest.set(i, x, .055 + Math.abs(Math.sin(t * 9)) * .05, z + t * 1.1, 1 - smooth(k * 1.6 - .6)); }
      for (let i = 0; i < 3; i++) { staff.set(i, 1.3, .055, -.85 + i * .5); size(says[i], pop(row(s, 1.2, i, 3)) * (1 - from(s, 2.1)) * .8); }
      size(page, pop(row(s, 2, 0, 2)));
    },
    labels: [['Quiet weekends', -.4, .75, .4, 1], ['Host and bartenders', 1.15, 1.35, -.35, 2], ['Stage too far away', -1.15, 1.0, -.6, 3], ['Too much room', -.75, .35, .75, 3], ['No more prizes', .75, .62, .85, 3]],
  };
}

export const MODELS = [care, cloud, debate, shelf, bar];
