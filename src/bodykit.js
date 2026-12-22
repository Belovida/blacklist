// Bolt-on customisation for the baked car models: spoilers, hoods, front splitters, side skirts,
// rear diffusers and replacement wheels with paintable rims. The car body is one baked mesh,
// so every part is measured against it with raycasts (front = +z, rear = −z, width = x).
import * as THREE from 'three';

export const KIT = {
  spoiler: [['stock', 'Стандарт', 0], ['lip', 'Утиный хвост', 900], ['roof', 'Спойлер на крышу', 1100], ['gt', 'GT-антикрыло', 2200], ['swan', 'Антикрыло «лебединая шея»', 3200]],
  hood: [['stock', 'Стандарт', 0], ['scoop', 'Воздухозаборник', 1200], ['vents', 'Жабры', 1400], ['carbon', 'Карбоновый капот', 1800], ['ram', 'Компрессор', 2600]],
  front: [['stock', 'Стандарт', 0], ['splitter', 'Сплиттер', 900], ['canards', 'Сплиттер + клыки', 1500]],
  skirts: [['stock', 'Стандарт', 0], ['skirts', 'Пороги', 800], ['wide', 'Пороги с плавниками', 1300]],
  rear: [['stock', 'Стандарт', 0], ['diffuser', 'Диффузор', 1000], ['race', 'Гоночный диффузор', 1700]],
  wheels: [['stock', 'Заводские', 0], ['five', '5 спиц', 1200], ['mesh', 'Сеточка', 1500], ['dish', 'Глубокая полка', 1600], ['fan', 'Турбина', 1800], ['twin', '10 двойных спиц', 2000]],
};
// parts that make no sense on a body: open cars have no roof to carry a spoiler
export const KIT_SKIP = { viper: ['roof'], touge: ['roof'] };
// colour of the bolt-on parts: 'body' follows the paint
export const KIT_COLORS = [['carbon', 'Карбон', 0x1b1b1f], ['black', 'Чёрный глянец', 0x0c0c0e], ['body', 'Цвет кузова', null], ['white', 'Белый', 0xf2f2f2], ['red', 'Красный', 0xd81e2a], ['gold', 'Золото', 0xc9a227]];
export const RIM_COLORS = [0xd9dde2, 0x8a9099, 0x1a1a1d, 0xc9a227, 0xb87333, 0xd81e2a, 0x1d4fd8, 0x27c46b, 0xf2f2f2, 0xff5b16];

let carbonTex = null;
function carbon() {
  if (carbonTex) return carbonTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#16161a'; x.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const g = x.createLinearGradient(i * 8, j * 8, i * 8 + 8, j * 8 + 8); const a = (i + j) % 2; g.addColorStop(0, a ? '#2b2b31' : '#121215'); g.addColorStop(1, a ? '#121215' : '#2b2b31'); x.fillStyle = g; x.fillRect(i * 8, j * 8, 8, 8); }
  carbonTex = new THREE.CanvasTexture(c); carbonTex.wrapS = carbonTex.wrapT = THREE.RepeatWrapping; carbonTex.repeat.set(4, 4); carbonTex.colorSpace = THREE.SRGBColorSpace; return carbonTex;
}

// Height fields of the body, sampled once per car: roof/bonnet/boot from above, floor from below, bumpers
// from the front and rear, flanks from the side. Every part below is shaped on them, so it sits on this very car.
function bodyFields(meshes, box) {
  const NX = 72, NY = 48, NZ = 190, o = box.min, W = box.max.x - o.x, H = box.max.y - o.y, L = box.max.z - o.z;
  const grid = (a, b) => new Float32Array(a * b).fill(NaN), top = grid(NX, NZ), bot = grid(NX, NZ), front = grid(NX, NY), rear = grid(NX, NY), left = grid(NZ, NY), right = grid(NZ, NY);
  const plot = (g, n, m, u, v, d, up) => { // rasterise one triangle: u,v in cells, d = depth, keep the largest (up) or the smallest
    const u0 = Math.max(0, Math.ceil(Math.min(...u) - .5)), u1 = Math.min(n - 1, Math.floor(Math.max(...u) + .5)), v0 = Math.max(0, Math.ceil(Math.min(...v) - .5)), v1 = Math.min(m - 1, Math.floor(Math.max(...v) + .5));
    const den = (v[1] - v[2]) * (u[0] - u[2]) + (u[2] - u[1]) * (v[0] - v[2]); if (Math.abs(den) < 1e-7) return;
    for (let i = u0; i <= u1; i++) for (let j = v0; j <= v1; j++) {
      const a = ((v[1] - v[2]) * (i - u[2]) + (u[2] - u[1]) * (j - v[2])) / den, b = ((v[2] - v[0]) * (i - u[2]) + (u[0] - u[2]) * (j - v[2])) / den, c = 1 - a - b;
      if (a < -.02 || b < -.02 || c < -.02) continue; const q = a * d[0] + b * d[1] + c * d[2], k = i * m + j;
      if (!(up ? g[k] >= q : g[k] <= q)) g[k] = q;
    }
  };
  const P = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (const me of meshes) {
    const at = me.geometry.attributes.position, ix = me.geometry.index, n = ix ? ix.count : at.count;
    for (let t = 0; t < n; t += 3) {
      for (let k = 0; k < 3; k++) P[k].fromBufferAttribute(at, ix ? ix.getX(t + k) : t + k).applyMatrix4(me.matrixWorld);
      const x = P.map((p) => (p.x - o.x) / W * (NX - 1)), y = P.map((p) => (p.y - o.y) / H * (NY - 1)), z = P.map((p) => (p.z - o.z) / L * (NZ - 1)), X = P.map((p) => p.x), Y = P.map((p) => p.y), Z = P.map((p) => p.z);
      plot(top, NX, NZ, x, z, Y, true); plot(bot, NX, NZ, x, z, Y, false); plot(front, NX, NY, x, y, Z, true); plot(rear, NX, NY, x, y, Z, false);
      if (X[0] + X[1] + X[2] < 0) plot(left, NZ, NY, z, y, X, false); else plot(right, NZ, NY, z, y, X, true);
    }
  }
  const read = (g, n, m, a0, al, b0, bl) => (a, b) => { // bilinear, ignoring empty cells
    const u = Math.min(n - 1.001, Math.max(0, (a - a0) / al * (n - 1))), v = Math.min(m - 1.001, Math.max(0, (b - b0) / bl * (m - 1))), i = u | 0, j = v | 0; let t = 0, w = 0;
    for (const [q, r, f] of [[i, j, (1 - u + i) * (1 - v + j)], [i + 1, j, (u - i) * (1 - v + j)], [i, j + 1, (1 - u + i) * (v - j)], [i + 1, j + 1, (u - i) * (v - j)]]) { const h = g[q * m + r]; if (h === h) { t += h * (f + 1e-6); w += f + 1e-6; } }
    return w ? t / w : NaN;
  };
  return { top: read(top, NX, NZ, o.x, W, o.z, L), bot: read(bot, NX, NZ, o.x, W, o.z, L), front: read(front, NX, NY, o.x, W, o.y, H), rear: read(rear, NX, NY, o.x, W, o.y, H), left: read(left, NZ, NY, o.z, L, o.y, H), right: read(right, NZ, NY, o.z, L, o.y, H) };
}
const steps = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
const pick = (list, q) => { const v = list.filter((n) => n === n).sort((a, b) => a - b); return v.length ? v[Math.min(v.length - 1, Math.floor(q * v.length))] : NaN; };

// measure the baked body once per model
export function measureCar(model, box) {
  const meshes = []; model.traverse((o) => o.isMesh && meshes.push(o));
  const rc = new THREE.Raycaster(), W = box.max.x - box.min.x, L = box.max.z - box.min.z, H = box.max.y - box.min.y;
  const cast = (from, dir) => { rc.set(from, dir); rc.far = 20; const h = rc.intersectObjects(meshes, false)[0]; return h ? h.point : null; };
  const down = (x, z) => cast(new THREE.Vector3(x, box.max.y + 1, z), new THREE.Vector3(0, -1, 0));
  const side = (s, y, z) => cast(new THREE.Vector3(s * (W + 2), y, z), new THREE.Vector3(-s, 0, 0));
  const along = (s, x, y) => cast(new THREE.Vector3(x, y, s * (L + 2)), new THREE.Vector3(0, 0, -s));
  // roof line: height profile along the centre
  const prof = []; for (let k = 0; k <= 40; k++) { const z = box.min.z + L * k / 40, p = down(0, z); prof.push([z, p ? p.y : box.min.y]); }
  const topY = Math.max(...prof.map((p) => p[1]));
  let roofRear = box.min.z + L * .35; for (const [z, y] of prof) if (y > topY - .08) { roofRear = z; break; }
  // trunk: highest point in the last 18% behind the cabin; hood: the front quarter
  // tail deck: just in front of the rear edge (a wing sits on it)
  const tz0 = box.min.z + L * .09, tp = down(0, tz0), tr = [tz0, tp ? tp.y : box.min.y + H * .55];
  const hz = box.max.z - L * .2, hp = down(0, hz), hp2 = down(0, hz - L * .08);
  // factory paint: the most common colour on the doors and the bonnet (stripes and vinyls are the minority)
  let paint = null;
  { const cache = new Map(), px = (map, uv) => { try { let c = cache.get(map); const im = map.image; if (!c) { const cv = document.createElement('canvas'); cv.width = Math.min(512, im.width); cv.height = Math.min(512, im.height); const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, cv.width, cv.height); c = { g, w: cv.width, h: cv.height }; cache.set(map, c); }
      const x = Math.floor(((uv.x % 1) + 1) % 1 * c.w), y = Math.floor(((map.flipY === false ? uv.y : 1 - uv.y) % 1 + 1) % 1 * c.h); const d = c.g.getImageData(x, y, 1, 1).data; return [d[0], d[1], d[2]]; } catch (e) { return null; } };
    const bins = new Map();
    const take = (from, dir) => { rc.set(from, dir); const h = rc.intersectObjects(meshes, false)[0], map = h && h.object.material && h.object.material.map; if (!h || !h.uv || !map || !map.image) return; const c = px(map, h.uv); if (!c) return;
      const l = (c[0] + c[1] + c[2]) / 3; if (l < 14) return; const key = [c[0] >> 5, c[1] >> 5, c[2] >> 5].join(','), e = bins.get(key) || { n: 0, r: 0, g: 0, b: 0 }; e.n++; e.r += c[0]; e.g += c[1]; e.b += c[2]; bins.set(key, e); };
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) take(new THREE.Vector3(s * (W + 2), box.min.y + H * (.3 + j * .07), box.min.z + L * (.14 + i * .09)), new THREE.Vector3(-s, 0, 0));
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) take(new THREE.Vector3(-W * .3 + j * W * .2, box.max.y + 1, box.max.z - L * (.06 + i * .04)), new THREE.Vector3(0, -1, 0));
    let best = null; for (const e of bins.values()) if (!best || e.n > best.n) best = e;
    if (best) paint = ((best.r / best.n) << 16) | ((best.g / best.n) << 8) | (best.b / best.n); }

  // wheels: side rays just above the ground only hit tyres (and the low ends of the bumpers). Two chords per tyre
  // (at two heights) give the circle: centre z, radius and the outer face of the tyre.
  const wheels = [], zMid = (box.min.z + box.max.z) / 2;
  const runsAt = (s, y) => { const runs = []; let cur = null;
    for (let z = box.min.z; z <= box.max.z; z += .015) { const p = side(s, y, z), ok = p && Math.abs(p.x) > W / 2 - .4;
      if (ok) { if (cur && z - cur.z1 < .05) { cur.z1 = z; cur.x = Math.max(cur.x, Math.abs(p.x)); } else runs.push(cur = { z0: z, z1: z, x: Math.abs(p.x) }); } }
    return runs.filter((r) => r.z1 - r.z0 > .08); };
  for (const s of [-1, 1]) {
    const y1 = box.min.y + .06, y2 = box.min.y + .16, R1 = runsAt(s, y1), R2 = runsAt(s, y2);
    for (const half of [1, -1]) {
      const inZone = (r) => { const d = ((r.z0 + r.z1) / 2 - zMid) * half; return d > L * .12 && d < L * .38 && r.z1 - r.z0 < L * .25; };
      const a = R1.filter(inZone).sort((p, q) => (q.z1 - q.z0) - (p.z1 - p.z0))[0]; if (!a) continue;
      const zc = (a.z0 + a.z1) / 2, b = R2.filter((r) => r.z0 < zc && r.z1 > zc && r.z1 - r.z0 < L * .25)[0];
      const c1 = (a.z1 - a.z0) / 2, h1 = y1 - box.min.y; let r = (c1 * c1 + h1 * h1) / (2 * h1);
      if (b) { const c2 = (b.z1 - b.z0) / 2, h2 = y2 - box.min.y, yc = (c2 * c2 + h2 * h2 - c1 * c1 - h1 * h1) / (2 * (h2 - h1)); if (yc > .15 && yc < .6) r = yc; }
      r = Math.min(Math.max(r * 1.03, L * .058), L * .085, H * .3); // a hair bigger than the stock tyre so it is covered
      const face = Math.max(a.x, b ? b.x : 0);
      wheels.push({ x: s * face, y: box.min.y + r, z: b ? ((b.z0 + b.z1) / 2 + zc) / 2 : zc, r, s, half });
    }
  }
  // one size and position per axle: the larger of the two sides (so both stock tyres are covered), mirrored if a side was missed
  for (const half of [1, -1]) {
    const ax = wheels.filter((w) => w.half === half); if (!ax.length) continue;
    let r = Math.max(...ax.map((w) => w.r)); if (r <= L * .061) r = L * .07; // only the clamp floor: the chord was not a tyre
    const z = ax.reduce((t, w) => t + w.z, 0) / ax.length, x = Math.max(...ax.map((w) => Math.abs(w.x)));
    for (const s of [-1, 1]) { let w = ax.find((q) => q.s === s); if (!w) wheels.push(w = { s, half }); Object.assign(w, { x: s * x, y: box.min.y + r, z, r }); }
  }
  const F = bodyFields(meshes, box), y0 = box.min.y;
  // bonnet: from the nose back to where the windscreen starts to climb
  let cowl = box.max.z - L * .3; for (let z = box.max.z - L * .15; z > box.max.z - L * .4; z -= .02) if ((F.top(0, z - .14) - F.top(0, z)) / .14 > .33) { cowl = z; break; }
  let nose = box.max.z - L * .05; for (let z = box.max.z; z > cowl; z -= .02) if ((F.top(0, z - .1) - F.top(0, z)) / .1 < .45 && F.top(0, z) > y0 + H * .4) { nose = z; break; }
  // boot (or, on a hatchback, the roof) edge: the first flat part when coming from behind
  const deck = (x) => { for (let z = box.min.z; z < box.min.z + L * .42; z += .015) { const t = F.top(x, z); if (t === t && t > y0 + H * .46 && (F.top(x, z + .1) - t) / .1 < .42) return z; } return NaN; };
  const deckZ = pick([-.1, -.05, 0, .05, .1].map((k) => deck(k * W)), .5), bow = Math.min(.42, Math.max(0, pick([-.34, -.3, -.25, .25, .3, .34].map((k) => (deck(k * W) - deckZ) / (k * W) ** 2), .5) || 0)), deckAt = (x) => deckZ + bow * x * x;
  // lowest points of the bumpers and sills
  const lowF = pick(steps(-.3, .3, 13).map((k) => pick(steps(box.max.z - L * .1, box.max.z - .04, 8).map((z) => F.bot(k * W, z)), 0)), .3), lowR = pick(steps(-.26, .26, 13).map((k) => pick(steps(box.min.z, box.min.z + L * .12, 10).map((z) => F.bot(k * W, z)), 0)), .3);
  for (const w of wheels) { const side = w.s < 0 ? F.left : F.right, face = pick(steps(-.6, .6, 7).flatMap((a) => steps(-.6, .6, 7).map((b) => Math.abs(side(w.z + a * w.r, w.y + b * w.r)))), .97); if (face > Math.abs(w.x) && face < Math.abs(w.x) + .09) w.x = w.s * face; }
  for (const half of [1, -1]) { const ax = wheels.filter((w) => w.half === half), x = Math.max(...ax.map((w) => Math.abs(w.x))); for (const w of ax) w.x = w.s * x; }
  const hoodY = hp ? hp.y : box.min.y + H * .6, slope = hp && hp2 ? Math.atan2(hp2.y - hp.y, L * .08) : 0;
  const sill = (s) => { const p = side(s, box.min.y + H * .2, (box.min.z + box.max.z) / 2); return p ? Math.abs(p.x) : W / 2 - .05; };
  const frontZ = (along(1, 0, box.min.y + H * .22) || { z: box.max.z }).z, rearZ = (along(-1, 0, box.min.y + H * .22) || { z: box.min.z }).z;
  return { box, W, L, H, topY, roofRear, trunkZ: tr[0], trunkY: tr[1], hoodZ: hz, hoodY, hoodSlope: slope, sillL: sill(-1), sillR: sill(1), frontZ, rearZ, wheels, down, along, paint, F, cowl, nose, deckZ, deckAt, lowF, lowR };
}

const boxG = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
// a solid sheet over a grid: at(u, v) gives the upper point [x, y, z]; the lower side is `thick` below it (a number or a function)
function sheet(nu, nv, at, thick = .02) {
  const pos = [], idx = [], T = (u, v) => (typeof thick === 'function' ? thick(u, v) : thick), row = nv + 1, half = (nu + 1) * row;
  for (const low of [0, 1]) for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const p = at(i / nu, j / nv); pos.push(p[0], p[1] - (low ? T(i / nu, j / nv) : 0), p[2]); }
  const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * row + j; quad(a, a + 1, a + row + 1, a + row); quad(half + a, half + a + row, half + a + row + 1, half + a + 1); }
  for (let i = 0; i < nu; i++) { const a = i * row, b = a + nv; quad(a, a + row, half + a + row, half + a); quad(b, half + b, half + b + row, b + row); }
  for (let j = 0; j < nv; j++) { const a = j, b = nu * row + j; quad(a, half + a, half + a + 1, a + 1); quad(b, b + 1, half + b + 1, half + b); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  // point the faces outwards whichever way the grid runs
  const A = at(.5, .4), B = at(.5, .6), C = at(.6, .5), up = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]);
  if (up < 0) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; } g.setIndex(idx);
  g = g.toNonIndexed(); g.computeVertexNormals(); return g;
}
const ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
function wingGeo(span, chord, thick) { // aerofoil cross-section extruded across the car
  const s = new THREE.Shape(); s.moveTo(-chord / 2, 0); s.quadraticCurveTo(-chord * .2, thick * 1.6, chord / 2, thick * .5); s.lineTo(chord / 2, -thick * .2); s.quadraticCurveTo(0, -thick * .3, -chord / 2, 0);
  return new THREE.ExtrudeGeometry(s, { depth: span, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -span / 2).rotateY(Math.PI / 2);
}
function rimGeo(style, r) {
  const parts = [], rr = r * .68; // rim inside a visible tyre sidewall
  const ring = new THREE.TorusGeometry(rr, r * .06, 6, 28); parts.push(ring);
  if (style === 'dish') { parts.push(new THREE.TorusGeometry(rr * .8, r * .025, 5, 28), new THREE.TorusGeometry(rr * .5, r * .035, 5, 24)); for (let k = 0; k < 5; k++) parts.push(new THREE.CylinderGeometry(r * .045, r * .045, .035, 6).rotateX(Math.PI / 2).translate(0, rr * .33, .01).rotateZ(k * Math.PI * 2 / 5)); }
  else if (style === 'five') for (let k = 0; k < 5; k++) parts.push(new THREE.CylinderGeometry(r * .04, r * .09, rr * .95, 6).translate(0, rr * .48, 0).rotateZ(k * Math.PI * 2 / 5));
  else if (style === 'twin') for (let k = 0; k < 10; k++) parts.push(boxG(r * .05, rr * .95, .03, 0, rr * .48, 0).rotateZ(.08).rotateZ(k * Math.PI / 5));
  else if (style === 'mesh') { for (let k = 0; k < 12; k++) { parts.push(boxG(r * .03, rr * 1.9, .025, 0, 0, 0).rotateZ(.35).rotateZ(k * Math.PI / 6)); } }
  else if (style === 'fan') { for (let k = 0; k < 14; k++) parts.push(boxG(r * .16, rr * .8, .02, 0, rr * .5, 0).rotateY(.55).rotateZ(k * Math.PI * 2 / 14)); parts.push(new THREE.CylinderGeometry(rr, rr, .01, 28).rotateX(Math.PI / 2).translate(0, 0, -.05)); }
  parts.push(new THREE.CylinderGeometry(r * .18, r * .2, .06, 10).rotateX(Math.PI / 2)); // hub
  return parts;
}
function merge(list) { // minimal merge: same attributes (position, normal, uv)
  const geos = list.map((g) => (g.index ? g.toNonIndexed() : g)); let n = 0; for (const g of geos) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const g of geos) { if (!g.attributes.normal) g.computeVertexNormals(); pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return g;
}

// build (or rebuild) the parts on a car group. cfg: { spoiler, hood, front, skirts, rear, wheels, color, rim }
export function buildKit(group, M, cfg, bodyColor, mat) {
  let root = group.getObjectByName('owd-kit'); if (root) { group.remove(root); root.traverse((o) => o.geometry && o.geometry.dispose()); }
  root = new THREE.Group(); root.name = 'owd-kit'; root.userData.keep = true; group.add(root);
  const kc = KIT_COLORS.find((k) => k[0] === cfg.color) || KIT_COLORS[0];
  const partMat = kc[0] === 'carbon' ? mat({ map: carbon(), color: 0xffffff, roughness: .35 }) : mat({ color: kc[2] ?? bodyColor, roughness: .3 });
  const darkMat = mat({ color: 0x0b0b0d, roughness: .6 });
  const add = (geos, m = partMat) => { const g = merge(Array.isArray(geos) ? geos : [geos]); const x = new THREE.Mesh(g, m); x.castShadow = true; root.add(x); return x; };
  const { box, W, L, H, F } = M, y0 = box.min.y, lerp = (a, b, t) => a + (b - a) * t;
  // body height with a fallback, softened so the parts bridge panel gaps
  const top = (x, z, d = .03) => { const v = [F.top(x, z), F.top(x - d, z), F.top(x + d, z), F.top(x, z - d), F.top(x, z + d)].filter((q) => q === q); return v.length ? v.reduce((t, q) => t + q, 0) / v.length : y0 + H * .6; };
  const glow = () => mat({ color: 0xff2020, emissive: 0xff0000, emissiveIntensity: 1.5 });
  // ---- spoilers
  if (cfg.spoiler === 'lip') { // ducktail: grows out of the boot edge and follows its curve
    let hw = W * .3; const y1 = top(0, M.deckZ + .06); while (hw < W * .42 && [hw + .02, -hw - .02].every((x) => { const h = top(x, M.deckAt(x) + .06); return y1 - h < .045; })) hw += .02;
    const crown = Math.max(0, y1 - (top(hw, M.deckAt(hw) + .06) + top(-hw, M.deckAt(hw) + .06)) / 2) / (hw * hw), arch = Math.min(crown, .04 / (hw * hw));
    add(sheet(26, 7, (u, v) => { const x = lerp(-hw, hw, u), e = M.deckAt(x), end = ease((1 - Math.abs(2 * u - 1)) * 5), z = lerp(e + .2, e - .055, v); return [x, lerp(top(x, z) + .004, y1 - arch * x * x + .006 + .085 * end * v * v, ease(v * 2.2)), z]; }, (u, v) => .012 + .05 * v));
  }
  if (cfg.spoiler === 'roof') { // carries the roof line on past the rear screen
    const hw = W * .29, zr = M.roofRear; add(sheet(20, 7, (u, v) => { const x = lerp(-hw, hw, u) * (1 - .06 * v), a = top(x, zr + .12), b = top(x, zr + .02), z = lerp(zr + .1, zr - .24, v); return [x, z > zr + .02 ? top(x, z) + .012 : b + .012 + Math.max(-.25, (b - a) / .1 * .55) * (zr + .02 - z) + .03 * v * v, z]; }, (u, v) => .02 + .012 * v));
  }
  if (cfg.spoiler === 'gt' || cfg.spoiler === 'swan') {
    const swan = cfg.spoiler === 'swan', span = W * (swan ? .94 : .86), wz = M.deckZ + (swan ? .1 : .13), sx = W * (swan ? .21 : .25), base = Math.max(top(sx, wz + .06), top(-sx, wz + .06), top(0, wz)), wy = base + (swan ? .27 : .2);
    const g = [wingGeo(span, swan ? .36 : .31, .05).rotateX(-.12).translate(0, wy, wz)];
    const plate = new THREE.Shape(); plate.moveTo(-.2, .05); plate.lineTo(.17, .03); plate.lineTo(.2, -.02); plate.lineTo(.1, -.1); plate.lineTo(-.2, -.13);
    for (const s of [-1, 1]) {
      g.push(new THREE.ExtrudeGeometry(plate, { depth: .016, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(s * span * .5 + .008, wy, wz));
      const x = s * sx, foot = top(x, wz + .1), up = new THREE.Shape(); // upright drawn in the (z, y) plane
      if (swan) { up.moveTo(.04, foot - wy - .03); up.lineTo(.2, foot - wy - .03); up.lineTo(.17, .02); up.quadraticCurveTo(.13, .1, 0, .085); up.lineTo(-.03, .02); up.lineTo(.02, .04); up.quadraticCurveTo(.08, .05, .1, 0); }
      else { up.moveTo(.02, foot - wy - .03); up.lineTo(.17, foot - wy - .03); up.lineTo(.08, .015); up.lineTo(-.05, .01); }
      g.push(new THREE.ExtrudeGeometry(up, { depth: .022, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(x + .011, wy, wz));
      g.push(sheet(3, 4, (u, v) => { const px = x + lerp(-.05, .05, u), pz = wz + lerp(.01, .2, v); return [px, top(px, pz) + .012, pz]; }, .02));
    }
    add(g);
  }
  // ---- bonnet
  const len = Math.min(M.nose - M.cowl, L * .3), mid = M.cowl + len * .5, onHood = (x0, x1, z0, z1, off, nu = 8, nv = 8, t = .02) => sheet(nu, nv, (u, v) => { const x = lerp(x0, x1, u), z = lerp(z0, z1, v); return [x, top(x, z) + (typeof off === 'function' ? off(u, v) : off), z]; }, t);
  if (cfg.hood === 'scoop') { // low intake, open at the front, melting into the bonnet towards the screen
    const w = W * .13, z1 = mid + L * .035, z0 = z1 - L * .13, h = (u, v) => .012 + .072 * ease((1 - Math.abs(2 * u - 1)) * 4) * ease(v * 1.15);
    add(onHood(-w, w, z0, z1, h, 16, 12, .03));
    add(sheet(12, 1, (u, v) => { const x = lerp(-w * .74, w * .74, u); return [x, top(x, z1) + lerp(.012, .066, v), z1 + .002 + .001 * v]; }, .004), darkMat);
    add(boxG(w * 1.4, .05, .006, 0, top(0, z1) + .038, z1 + .004), darkMat);
  }
  if (cfg.hood === 'vents') for (const s of [-1, 1]) { // recessed louvres, each slat follows the bonnet
    const a = s * W * .1, b = s * W * .25, z0 = mid - L * .06, z1 = mid + L * .035; add(onHood(a, b, z0, z1, .004, 8, 8, .012), darkMat);
    for (let k = 0; k < 5; k++) { const z = lerp(z0, z1, (k + .1) / 5); add(onHood(a, b, z, z + (z1 - z0) / 5 * .74, (u, v) => .007 + .016 * v, 8, 2, .006)); }
  }
  if (cfg.hood === 'carbon') { // the whole panel, laid over the original one
    const row = (z) => { let x = .1; const c = pick(steps(-.16, .16, 9).map((k) => F.top(k * W, z)), .5); while (x < W * .36 && [1, -1].every((s) => { const h = F.top(s * (x + .06), z); return h === h && c - h < (z > M.nose - L * .07 ? .06 : .1) && (x < W * .24 || (F.top(s * x, z) - h) / .06 < .5); })) x += .02; return x; };
    const crest = steps(M.cowl + .05, M.nose - .05, 19).map((z) => pick(steps(-.16, .16, 9).map((k) => F.top(k * W, z)), .5));
    const raw0 = steps(M.cowl + .05, M.nose - .05, 19).map(row), usual = pick(raw0, .6), raw = raw0.map((x) => x); raw.forEach((x, i) => { raw[i] = i < 13 ? Math.max(x, usual * .88) : Math.max(raw[i - 1] * .91, Math.min(raw[i - 1], x)); }); const kw = raw.map((_, i) => Math.min(...raw.slice(Math.max(0, i - 1), i + 2))), g0 = kw.map((_, i) => { const a = kw.slice(Math.max(0, i - 3), i + 4); return a.reduce((t, q) => t + q, 0) / a.length; });
    const g = sheet(24, 18, (u, v) => { const z = lerp(M.cowl + .05, M.nose - .05, v), k = Math.min(g0[Math.round(v * 18)], kw[Math.round(v * 18)] + .03), x = lerp(-k, k, u); return [x, Math.max(top(x, z, .02), F.top(x, z) || 0, crest[Math.round(v * 18)] - .1) + .014, z]; }, .02);
    add(g, partMat);
  }
  if (cfg.hood === 'ram') { // supercharger through the bonnet
    const z = mid, y = Math.min(top(-.14, z), top(.14, z), top(0, z + .16)); const chrome = mat({ color: 0xc9cdd2, metalness: .55, roughness: .3 });
    add([boxG(.28, .13, .34, 0, y + .045, z), ...[-2, -1, 0, 1, 2].map((k) => boxG(.3, .012, .02, 0, y + .115, z + k * .06))], chrome);
    const hat = new THREE.Shape(); hat.moveTo(-.17, 0); hat.lineTo(.15, 0); hat.lineTo(.15, .095); hat.quadraticCurveTo(-.05, .1, -.17, .025);
    add(new THREE.ExtrudeGeometry(hat, { depth: .36, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(.18, y + .115, z)); add(boxG(.32, .066, .006, 0, y + .166, z + .152), darkMat);
  }
  // ---- front: a blade under the bumper that follows its outline
  if (cfg.front === 'splitter' || cfg.front === 'canards') {
    const hw = W * .43, y = Math.max(M.lowF, y0 + .07), edge = (x) => { const v = pick(steps(y + .01, y + .16, 6).map((q) => F.front(x, q)), .9); return v === v ? v : M.frontZ - .3 * Math.abs(2 * x / W) ** 3; };
    const line = steps(-hw, hw, 25).map(edge), smooth = line.map((_, i) => { const a = line.slice(Math.max(0, i - 2), i + 3); return a.reduce((t, q) => t + q, 0) / a.length; });
    const zAt = (u) => { const k = Math.min(23.999, u * 24), i = k | 0; return lerp(smooth[i], smooth[i + 1], k - i); };
    add(sheet(24, 2, (u, v) => { const z = zAt(u); return [lerp(-hw, hw, u), y + .004 - .008 * v, lerp(z - .22, z + .065, v)]; }, .02));
    if (cfg.front === 'canards') for (const s of [-1, 1]) for (const k of [0, 1]) { // two dive planes wrapped round the corner
      const yc = y0 + H * (.3 + .1 * k), c = steps(.36, .475, 9).map((q) => { const x = s * q * W, z = F.front(x, yc); return z === z && z > M.frontZ - L * .14 ? [x, z] : null; }).filter(Boolean); if (c.length < 3) continue;
      const n = c.length - 1; add(sheet(n, 2, (u, v) => { const i = Math.round(u * n), p = c[i], q = c[Math.max(0, i - 1)], r = c[Math.min(n, i + 1)]; let nx = -(r[1] - q[1]) * s, nz = (r[0] - q[0]) * s; const l = Math.hypot(nx, nz) || 1; nx *= s / l; nz /= l; const o = lerp(-.02, .075 * ease(.35 + u * .9), v); return [p[0] + nx * o, yc + .05 * u + .006 * v, p[1] + nz * o]; }, .012));
    }
  }
  // ---- sills
  if (cfg.skirts !== 'stock' && cfg.skirts) {
    const mz = (box.min.z + box.max.z) / 2, fw = M.wheels.filter((w) => w.z > mz), rw = M.wheels.filter((w) => w.z < mz);
    const z0 = rw.length ? Math.max(...rw.map((w) => w.z + w.r)) + .07 : box.min.z + L * .28, z1 = fw.length ? Math.min(...fw.map((w) => w.z - w.r)) - .07 : box.max.z - L * .28;
    for (const s of [-1, 1]) {
      const side = s < 0 ? F.left : F.right, wall = (z) => { const v = pick(steps(H * .11, H * .24, 6).map((q) => Math.abs(side(z, y0 + q))), .85); return v === v ? v : W * .46; }, floor = Math.max(y0 + .075, pick(steps(z0, z1, 12).flatMap((z) => [.36, .4, .43].map((q) => F.bot(s * q * W, z))), .25) || 0);
      const base = pick(steps(z0, z1, 14).map(wall), .5), out = (z) => lerp(base, wall(z), .4);
      add(sheet(18, 3, (u, v) => { const z = lerp(z0, z1, u), o = out(z) - .06 + (.06 + .055 * ease(Math.min(u, 1 - u) * 9)) * Math.min(1, v * 1.5); return [s * o, floor + (v > .67 ? .045 : .018), z]; }, (u, v) => (v > .67 ? .05 : .02)));
      if (cfg.skirts === 'wide') { const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(.3, 0); f.lineTo(.05, .13); f.lineTo(0, .13); add(new THREE.ExtrudeGeometry(f, { depth: .016, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(s * (out(z0 + .1) + .05) + .008, floor + .03, z0 + .02)); }
    }
  }
  // ---- diffuser: a tray tucked under the rear bumper, only its fins show
  if (cfg.rear === 'diffuser' || cfg.rear === 'race') {
    const race = cfg.rear === 'race', hw = W * (race ? .34 : .29), y = Math.max(M.lowR, y0 + .13), edge = (x) => { const v = pick(steps(y + .01, y + .14, 6).map((q) => F.rear(x, q)), .2); return v === v ? Math.min(v, M.rearZ + .25) : M.rearZ; };
    const e0 = pick(steps(-hw, hw, 11).map(edge), .4), tail = (x) => lerp(e0, edge(x), .5), back = race ? .075 : .035, g = [sheet(14, 4, (u, v) => { const x = lerp(-hw, hw, u); return [x, y + lerp(.012, -.055, v), lerp(tail(x) - back, tail(x) + .42, v)]; }, .018)];
    const n = race ? 7 : 5, fin = new THREE.Shape(); fin.moveTo(-back, .05); fin.lineTo(-back - .012, -.045); fin.lineTo(.05, -.068); fin.lineTo(.36, -.066); fin.lineTo(.36, -.04); fin.lineTo(.03, .03);
    for (let k = 0; k < n; k++) { const x = lerp(-hw * .94, hw * .94, k / (n - 1)); g.push(new THREE.ExtrudeGeometry(fin, { depth: .014, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(x + .007, y, tail(x))); }
    add(g); if (race) add(boxG(.11, .045, .02, 0, y + .035, tail(0) - back - .004), glow());
  }
  // wheels: a new tyre and rim cover the baked wheel; they spin with the car
  const spin = [];
  if (cfg.wheels && cfg.wheels !== 'stock') {
    const rimHex = new THREE.Color(cfg.rim ?? 0xd9dde2), rimMat = mat({ color: rimHex.clone().multiplyScalar(.62), metalness: .45, roughness: .34 }), dishMat = mat({ color: rimHex.clone().multiplyScalar(.2), metalness: .5, roughness: .4 }), tyre = mat({ color: 0x131315, roughness: .9 });
    for (const w of M.wheels) {
      const wg = new THREE.Group(); wg.position.set(w.x + w.s * .012, w.y, w.z); root.add(wg);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(w.r, w.r, .22, 28).rotateZ(Math.PI / 2).translate(-w.s * .1, 0, 0), tyre); wg.add(t);
      const sidewall = new THREE.Mesh(new THREE.RingGeometry(w.r * .7, w.r, 28).rotateY(w.s * Math.PI / 2), tyre); sidewall.position.x = w.s * .012; wg.add(sidewall);
      const spinner = new THREE.Group(); spinner.rotation.y = w.s * Math.PI / 2; spinner.position.x = w.s * .015; wg.add(spinner);
      const rim = new THREE.Mesh(merge(rimGeo(cfg.wheels, w.r)), rimMat); spinner.add(rim);
      const bg = new THREE.Mesh(new THREE.CircleGeometry(w.r * .7, 28), cfg.wheels === 'dish' ? dishMat : darkMat); bg.position.z = cfg.wheels === 'dish' ? -.002 : -.07; spinner.add(bg);
      spin.push({ g: rim, s: w.s });
    }
  }
  root.userData.spin = spin;
  return root;
}
