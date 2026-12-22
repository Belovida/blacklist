// Posters for the ready-made roadside billboards, whose panels come blank. All brands are invented for San Ardo.
import * as T from 'three';

const W = 768, H = 512, F = (s, k = 900) => `italic ${k} ${s}px "OWE Display","Arial Narrow",Arial`;
const grad = (c, x0, y0, x1, y1, ...stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
const text = (c, s, x, y, size, color, align = 'left', max = W - 60) => { c.font = F(size); c.textAlign = align; c.fillStyle = color; c.fillText(s, x, y, max); };
const rays = (c, x, y, n, color) => { c.fillStyle = color; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, b = a + Math.PI / n; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 1100, y + Math.sin(a) * 1100); c.lineTo(x + Math.cos(b) * 1100, y + Math.sin(b) * 1100); c.fill(); } };
const blob = (c, color, pts) => { c.fillStyle = color; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
const disc = (c, color, x, y, r) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };

export const POSTERS = [
  { name: 'NITRO COLA', draw(c) {
    c.fillStyle = '#d3192b'; c.fillRect(0, 0, W, H); rays(c, 590, 250, 14, '#e8323f');
    c.save(); c.translate(600, 262); c.rotate(.2);
    c.fillStyle = grad(c, -82, 0, 82, 0, '#8f0f1d', '#ff5a5f', '#c21a2c', '#6f0a16'); c.fillRect(-82, -170, 164, 340);
    c.fillStyle = grad(c, -82, 0, 82, 0, '#8b929b', '#f5f7fa', '#9aa2ab'); c.fillRect(-74, -190, 148, 22); c.fillRect(-74, 168, 148, 20);
    c.save(); c.rotate(-Math.PI / 2); text(c, 'NITRO', 0, 30, 96, '#fff6e6', 'center', 300); c.restore(); c.restore();
    for (let k = 0; k < 16; k++) disc(c, '#ffffff55', 470 + (k * 71) % 270, 40 + (k * 53) % 430, 4 + k % 4 * 3);
    text(c, 'NITRO', 36, 190, 190, '#ffffff', 'left', 420); text(c, 'COLA', 36, 340, 170, '#ffd23f', 'left', 420); text(c, 'Cold start. Every time.', 40, 440, 52, '#ffe9df', 'left', 420);
  } },
  { name: 'HAYES AUTO', draw(c) {
    c.fillStyle = '#ffb21f'; c.fillRect(0, 0, W, H); c.fillStyle = '#10224a'; c.fillRect(0, 372, W, 140); for (let x = -40; x < W; x += 74) blob(c, '#ffffff', [[x, 372], [x + 36, 372], [x + 10, 398], [x - 26, 398]]);
    c.save(); c.translate(640, 196); c.rotate(-.42); c.scale(.86, .86); c.fillStyle = '#10224a'; c.fillRect(-24, -110, 48, 250); disc(c, '#10224a', 0, -130, 66); disc(c, '#10224a', 0, 160, 52); disc(c, '#ffb21f', 0, 160, 22); blob(c, '#ffb21f', [[-26, -210], [26, -210], [22, -128], [-22, -128]]); c.restore();
    text(c, 'HAYES', 34, 190, 196, '#10224a', 'left', 440); text(c, 'AUTO SHOP', 38, 320, 118, '#d6321f', 'left', 450); text(c, 'Fixed by morning  •  Dock Street 14', 38, 465, 56, '#ffffff');
  } },
  { name: 'STARLITE MOTEL', draw(c) {
    c.fillStyle = grad(c, 0, 0, 0, H, '#1a1446', '#7b2c7e', '#ff7a5c'); c.fillRect(0, 0, W, H); disc(c, '#ffe2a0', 560, 330, 104);
    for (let k = 0; k < 40; k++) disc(c, '#ffffffcc', (k * 197) % W, (k * 83) % 220, 1.4 + k % 3);
    blob(c, '#22103c', [[0, 420], [140, 372], [300, 410], [470, 356], [W, 404], [W, H], [0, H]]);
    for (const [x, h] of [[640, 210], [700, 170], [470, 150]]) { c.fillStyle = '#160a2a'; c.fillRect(x, 420 - h, 9, h + 30); for (let a = 0; a < 7; a++) { const q = -Math.PI * (a + .5) / 7; blob(c, '#160a2a', [[x + 4, 420 - h], [x + 4 + Math.cos(q) * 62, 428 - h + Math.sin(q) * 34], [x + 8 + Math.cos(q) * 40, 438 - h + Math.sin(q) * 14]]); } }
    text(c, 'STARLITE', 34, 150, 150, '#8df4ff', 'left', 560); text(c, 'MOTEL', 34, 268, 126, '#ff8fb8', 'left', 420); text(c, 'Exit 12  •  Pool  •  No questions', 36, 478, 52, '#fff1d6');
  } },
  { name: 'TORQUE LAB', draw(c) {
    c.fillStyle = '#0d1418'; c.fillRect(0, 0, W, H); c.fillStyle = '#15313a'; for (let x = -200; x < W; x += 60) blob(c, '#13262d', [[x, H], [x + 26, H], [x + 226, 0], [x + 200, 0]]);
    c.save(); c.translate(590, 250); c.lineWidth = 34; c.strokeStyle = '#2b3b42'; c.beginPath(); c.arc(0, 0, 150, 2.3, 7.1); c.stroke(); c.strokeStyle = '#23c7b4'; c.beginPath(); c.arc(0, 0, 150, 2.3, 5.9); c.stroke(); c.strokeStyle = '#ff5b16'; c.beginPath(); c.arc(0, 0, 150, 6.1, 7.1); c.stroke();
    c.rotate(5.75); blob(c, '#ffffff', [[-16, -11], [138, 0], [-16, 11]]); disc(c, '#ffffff', 0, 0, 20); c.restore();
    text(c, 'TORQUE', 34, 168, 156, '#ffffff', 'left', 400); text(c, 'LAB', 34, 338, 156, '#23c7b4', 'left', 400); text(c, 'Tuning that bites', 38, 440, 60, '#ffb98f', 'left', 420);
  } },
  { name: 'FM 101.7', draw(c) {
    c.fillStyle = grad(c, 0, 0, W, H, '#1d4fd8', '#6a2bd9', '#ff3f92'); c.fillRect(0, 0, W, H);
    c.lineWidth = 16; for (let k = 0; k < 6; k++) { c.strokeStyle = `rgba(255,255,255,${.5 - k * .07})`; c.beginPath(); c.arc(640, 470, 70 + k * 62, Math.PI, Math.PI * 1.75); c.stroke(); } disc(c, '#ffd23f', 640, 470, 46);
    text(c, 'SAN ARDO', 34, 130, 112, '#ffffff', 'left', 520); text(c, '101.7', 34, 330, 230, '#ffd23f', 'left', 560); text(c, 'All night. No ads. Except this one.', 38, 450, 50, '#ffffff', 'left', 500);
  } },
  { name: 'LAST GAS', draw(c) {
    c.fillStyle = '#f3e6c8'; c.fillRect(0, 0, W, H); c.fillStyle = '#c2261d'; c.fillRect(0, 0, W, 34); c.fillRect(0, H - 34, W, 34);
    c.fillStyle = '#c2261d'; c.fillRect(560, 130, 130, 290); c.fillStyle = '#7d1410'; c.fillRect(544, 414, 162, 26); c.fillStyle = '#f3e6c8'; c.fillRect(580, 156, 90, 70); text(c, '3.99', 625, 208, 46, '#1c1c22', 'center', 84); c.lineWidth = 12; c.strokeStyle = '#1c1c22'; c.beginPath(); c.moveTo(690, 180); c.bezierCurveTo(756, 190, 744, 300, 716, 340); c.stroke(); disc(c, '#ffb21f', 625, 104, 44); text(c, 'G', 625, 124, 60, '#7d1410', 'center');
    text(c, 'LAST GAS', 36, 190, 156, '#c2261d', 'left', 480); text(c, 'BEFORE THE FLATS', 38, 280, 80, '#1c1c22', 'left', 480); text(c, 'Coffee, ice, bad advice', 40, 400, 56, '#5a4632', 'left', 480);
  } },
];

let sheet;
function posterSheet() {
  if (sheet) return sheet;
  const canvas = document.createElement('canvas'); canvas.width = W * 2; canvas.height = H * 3; const c = canvas.getContext('2d'), map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  const paint = () => { POSTERS.forEach((p, k) => { c.save(); c.translate(k % 2 * W, Math.floor(k / 2) * H); c.beginPath(); c.rect(0, 0, W, H); c.clip(); p.draw(c); c.restore(); }); map.needsUpdate = true; };
  paint(); document.fonts?.load(F(80), 'OWE').then(paint).catch(() => {}); // once more when the display face has arrived
  sheet = new T.MeshBasicMaterial({ map, color: 0xe6e2dc }); sheet.userData.outlineParameters = { visible: false }; return sheet;
}
/** Four posters for one double billboard: two panels, front and back. Sizes follow the model at scale 1. */
export function billboardPosters(seed) {
  const pos = [], uv = [], w = 4.42, h = 2.98, y = 14.32;
  [[-5.2, .60, 1], [5.2, .60, 1], [-5.2, -1.06, -1], [5.2, -1.06, -1]].forEach(([x, z, s], q) => {
    const k = (seed + q * (q > 1 ? 2 : 1)) % POSTERS.length, u = (k % 2) / 2, v = 1 - (Math.floor(k / 2) + 1) / 3, e = .002;
    const P = [[x - w * s, y - h, z], [x + w * s, y - h, z], [x + w * s, y + h, z], [x - w * s, y + h, z]], U = [[u + e, v + e], [u + .5 - e, v + e], [u + .5 - e, v + 1 / 3 - e], [u + e, v + 1 / 3 - e]];
    for (const n of [0, 1, 2, 0, 2, 3]) { pos.push(...P[n]); uv.push(...U[n]); }
  });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return new T.Mesh(g, posterSheet());
}
