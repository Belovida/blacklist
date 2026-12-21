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
  const hoodY = hp ? hp.y : box.min.y + H * .6, slope = hp && hp2 ? Math.atan2(hp2.y - hp.y, L * .08) : 0;
  const sill = (s) => { const p = side(s, box.min.y + H * .2, (box.min.z + box.max.z) / 2); return p ? Math.abs(p.x) : W / 2 - .05; };
  const frontZ = (along(1, 0, box.min.y + H * .22) || { z: box.max.z }).z, rearZ = (along(-1, 0, box.min.y + H * .22) || { z: box.min.z }).z;
  return { box, W, L, H, topY, roofRear, trunkZ: tr[0], trunkY: tr[1], hoodZ: hz, hoodY, hoodSlope: slope, sillL: sill(-1), sillR: sill(1), frontZ, rearZ, wheels, down, along, paint };
}

const boxG = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
function wingGeo(span, chord, thick) { // aerofoil cross-section extruded across the car
  const s = new THREE.Shape(); s.moveTo(-chord / 2, 0); s.quadraticCurveTo(-chord * .2, thick * 1.6, chord / 2, thick * .5); s.lineTo(chord / 2, -thick * .2); s.quadraticCurveTo(0, -thick * .3, -chord / 2, 0);
  return new THREE.ExtrudeGeometry(s, { depth: span, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -span / 2).rotateY(Math.PI / 2);
}
function rimGeo(style, r) {
  const parts = [], rr = r * .68; // rim inside a visible tyre sidewall
  const ring = new THREE.TorusGeometry(rr, r * .06, 6, 28); parts.push(ring);
  if (style === 'dish') { parts.push(new THREE.CylinderGeometry(rr, rr, .02, 28).rotateX(Math.PI / 2).translate(0, 0, -.06)); for (let k = 0; k < 5; k++) parts.push(boxG(r * .1, rr * .9, .03, 0, rr * .45, -.03).rotateZ(k * Math.PI * 2 / 5)); }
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
  const { box, W, L, H } = M, cx = 0;
  // spoilers
  const tz = M.trunkZ, ty = M.trunkY;
  if (cfg.spoiler === 'lip') add([wingGeo(W * .8, .26, .05).rotateX(-.25).translate(cx, ty + .03, box.min.z + Math.max(.12, (tz - box.min.z) * .35))]);
  if (cfg.spoiler === 'roof') add([wingGeo(W * .62, .34, .05).rotateX(-.18).translate(cx, M.topY - .02, M.roofRear - .12)]);
  if (cfg.spoiler === 'gt' || cfg.spoiler === 'swan') {
    const swan = cfg.spoiler === 'swan', span = W * (swan ? .98 : .9), wz = tz + (swan ? .1 : .06), wy = ty + (swan ? .3 : .22);
    const g = [wingGeo(span, swan ? .44 : .36, .06).rotateX(-.12).translate(cx, wy, wz)];
    for (const s of [-1, 1]) { g.push(boxG(.025, span * .14, swan ? .5 : .44, s * span * .5, wy, wz)); // end plates
      if (swan) g.push(boxG(.04, wy - ty + .14, .08, s * W * .22, (wy + ty) / 2 + .07, wz + .12), boxG(.04, .06, .22, s * W * .22, wy + .12, wz + .04));
      else g.push(boxG(.05, wy - ty + .02, .12, s * W * .25, (wy + ty) / 2, wz + .03)); }
    add(g);
  }
  // hood
  const hz = M.hoodZ, hy = M.hoodY, hs = M.hoodSlope;
  if (cfg.hood === 'scoop') {
    const zc = hz - L * .035, d = L * .1, pf = M.down(0, zc + d / 2), pb = M.down(0, zc - d / 2), yf = pf ? pf.y : hy, yb = pb ? pb.y : hy, sl = Math.atan2(yb - yf, d);
    const s = new THREE.Shape(); s.moveTo(-.2, 0); s.lineTo(.2, 0); s.lineTo(.16, .085); s.lineTo(-.16, .085);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .015, bevelThickness: .015 }).translate(0, -.01, -d / 2).rotateX(sl).translate(cx, (yf + yb) / 2, zc);
    add([g]); add([boxG(.3, .06, .015, 0, .045, d / 2 + .018).rotateX(sl).translate(cx, (yf + yb) / 2, zc)], darkMat);
  }
  if (cfg.hood === 'vents') for (const s of [-1, 1]) { add([boxG(W * .2, .02, L * .1, s * W * .18, hy + .005, hz - L * .02).rotateX(0)], darkMat); for (let k = 0; k < 4; k++) add([boxG(W * .2, .025, .025, s * W * .18, hy + .025, hz - L * .06 + k * L * .025)]); }
  if (cfg.hood === 'carbon') add([boxG(W * .62, .015, L * .24, cx, hy + .01, hz - L * .02).rotateX(hs * .5)], mat({ map: carbon(), color: 0xffffff, roughness: .3 }));
  if (cfg.hood === 'ram') { add([new THREE.CylinderGeometry(.16, .2, .16, 12).translate(cx, hy + .08, hz - L * .02)], mat({ color: 0xc9cdd2, metalness: .8, roughness: .25 })); add([boxG(.5, .14, .22, cx, hy + .2, hz - L * .02)], partMat); add([boxG(.46, .03, .2, cx, hy + .28, hz - L * .02)], darkMat); }
  // front
  if (cfg.front === 'splitter' || cfg.front === 'canards') { add([boxG(W * .8, .025, .16, cx, box.min.y + .1, M.frontZ - .05)]); if (cfg.front === 'canards') for (const s of [-1, 1]) { const x = s * W * .4, y = box.min.y + .3, p = M.along(1, x, y), z = p ? p.z : M.frontZ - .2; add([boxG(.16, .015, .12, 0, 0, 0).rotateZ(s * .35).translate(x, y, z + .02)]); } }
  // skirts
  if (cfg.skirts !== 'stock' && cfg.skirts) {
    const fw = M.wheels.filter((w) => w.z > (box.min.z + box.max.z) / 2), rw = M.wheels.filter((w) => w.z < (box.min.z + box.max.z) / 2);
    const z0 = rw.length ? Math.max(...rw.map((w) => w.z + w.r)) + .06 : box.min.z + L * .28, z1 = fw.length ? Math.min(...fw.map((w) => w.z - w.r)) - .06 : box.max.z - L * .28;
    for (const [s, sx] of [[-1, M.sillL], [1, M.sillR]]) { add([boxG(.06, .1, z1 - z0, s * (sx + .01), box.min.y + .14, (z0 + z1) / 2)]); if (cfg.skirts === 'wide') for (let k = 1; k < 4; k++) add([boxG(.1, .1, .02, s * (sx + .06), box.min.y + .2, z0 + (z1 - z0) * k / 4)]); }
  }
  // rear diffuser
  if (cfg.rear === 'diffuser' || cfg.rear === 'race') { const n = cfg.rear === 'race' ? 7 : 5, g = [boxG(W * .7, .03, .32, cx, box.min.y + .12, M.rearZ + .1).rotateX(-.08)]; for (let k = 0; k < n; k++) g.push(boxG(.02, cfg.rear === 'race' ? .18 : .12, .3, cx - W * .3 + k * W * .6 / (n - 1), box.min.y + .18, M.rearZ + .08)); add(g); if (cfg.rear === 'race') add([boxG(.12, .06, .02, cx, box.min.y + .2, M.rearZ - .02)], mat({ color: 0xff2020, emissive: 0xff0000, emissiveIntensity: 1.5 })); }
  // wheels: a new tyre and rim cover the baked wheel; they spin with the car
  const spin = [];
  if (cfg.wheels && cfg.wheels !== 'stock') {
    const rimMat = mat({ color: cfg.rim ?? 0xd9dde2, metalness: .85, roughness: .28 }), tyre = mat({ color: 0x131315, roughness: .9 });
    for (const w of M.wheels) {
      const wg = new THREE.Group(); wg.position.set(w.x + w.s * .012, w.y, w.z); root.add(wg);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(w.r, w.r, .22, 28).rotateZ(Math.PI / 2).translate(-w.s * .1, 0, 0), tyre); wg.add(t);
      const sidewall = new THREE.Mesh(new THREE.RingGeometry(w.r * .7, w.r, 28).rotateY(w.s * Math.PI / 2), tyre); sidewall.position.x = w.s * .012; wg.add(sidewall);
      const spinner = new THREE.Group(); spinner.rotation.y = w.s * Math.PI / 2; spinner.position.x = w.s * .015; wg.add(spinner);
      const rim = new THREE.Mesh(merge(rimGeo(cfg.wheels, w.r)), rimMat); spinner.add(rim);
      const bg = new THREE.Mesh(new THREE.CircleGeometry(w.r * .7, 28), darkMat); bg.position.z = -.07; spinner.add(bg);
      spin.push({ g: rim, s: w.s });
    }
  }
  root.userData.spin = spin;
  return root;
}
