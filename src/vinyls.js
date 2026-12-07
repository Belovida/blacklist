import { _L } from './i18n.js';
import * as THREE from 'three';

export const PAINTS = [
  [_L('Кобальт'), 0x244fed], [_L('Электрик'), 0x37c8ff], [_L('Ночной индиго'), 0x292c66],
  [_L('Алый'), 0xd81d2a], [_L('Вишня'), 0x80132e], [_L('Медный'), 0xb85e36],
  [_L('Янтарь'), 0xffb21f], [_L('Лайм'), 0xb0de35], [_L('Изумруд'), 0x16a058],
  [_L('Морская волна'), 0x137f88], [_L('Ледяная мята'), 0x8fe9cb], [_L('Фиолетовый'), 0x7a3ad8],
  [_L('Маджента'), 0xbc2883], [_L('Пыльная роза'), 0xff6fae], [_L('Лаванда'), 0xaba1ed],
  [_L('Жемчужный'), 0xf2f2f2], [_L('Слоновая кость'), 0xebe0c9], [_L('Ледяное серебро'), 0xadb8c8],
  [_L('Титан'), 0x8a8f99], [_L('Графит'), 0x474b55], [_L('Вулканический чёрный'), 0x101012],
  [_L('Песчаник'), 0xb69062], [_L('Оливковый'), 0x65764b], [_L('Бронза'), 0x855639],
];

export const VINYLS = [
  { id: 'apex', name: _L('Апекс'), colors: ['#f2ede1', '#f54c26'] },
  { id: 'oscillate', name: _L('Неоновые волны'), colors: ['#4ee4dc', '#8845f0'] },
  { id: 'cinder', name: _L('Искры'), colors: ['#ff9429', '#e83936'] },
  { id: 'whiteout', name: _L('Белый шум'), colors: ['#eef5fe', '#829dbd'] },
  { id: 'redline', name: _L('Красная зона'), colors: ['#ed3444', '#f9d7b3'] },
  { id: 'pitlane', name: _L('Пит-лейн'), colors: ['#ffd042', '#262931'] },
  { id: 'night-market', name: _L('Ночной рынок'), colors: ['#db4e9b', '#89e3fb'] },
  { id: 'sandstorm', name: _L('Песчаная буря'), colors: ['#ecc78b', '#a96234'] },
  { id: 'flames', name: _L('Языки пламени'), colors: ['#ffcf3a', '#e8361e'] },
  { id: 'twin', name: _L('Двойные полосы'), colors: ['#f4f2ec', '#1d4fd8'] },
  { id: 'checker', name: _L('Финишный флаг'), colors: ['#f4f2ec', '#121214'] },
  { id: 'bolt', name: _L('Молния'), colors: ['#ffe74a', '#2a2be0'] },
  { id: 'tiger', name: _L('Тигр'), colors: ['#ff8a1a', '#141414'] },
  { id: 'camo', name: _L('Городской камуфляж'), colors: ['#5d6168', '#9aa0a8'] },
  { id: 'sakura', name: _L('Сакура'), colors: ['#ffb3cf', '#f4f2ec'] },
  { id: 'circuit', name: _L('Микросхема'), colors: ['#36ffb5', '#0f5f4a'] },
  { id: 'shark', name: _L('Акулья пасть'), colors: ['#f4f2ec', '#d81e2a'] },
  { id: 'sunset', name: _L('Закат 84'), colors: ['#ff5b8a', '#ffb21f'] },
  { id: 'chevron', name: _L('Шевроны'), colors: ['#ffb21f', '#141414'] },
  { id: 'splatter', name: _L('Брызги краски'), colors: ['#8af23a', '#e83cff'] },
  { id: 'glitch', name: _L('Глитч'), colors: ['#37f3ff', '#ff2a6d'] },
  { id: 'scales', name: _L('Чешуя дракона'), colors: ['#1fbf7a', '#0b4d33'] },
  { id: 'stars', name: _L('Звёздная лента'), colors: ['#f4f2ec', '#1d3fa8'] },
// boss liveries: unlocked by beating that boss, then bought once
  { id: 'boss-tank', name: _L('Tank: красный капот'), colors: ['#d81e2a', '#121214'], boss: 10, price: 2000 },
  { id: 'boss-vee', name: _L('Lil\' Vee: бирюзовая волна'), colors: ['#2ee6d6', '#ff6fae'], boss: 9, price: 2500 },
  { id: 'boss-doc', name: _L('Doc: хромовые нити'), colors: ['#c9cdd2', '#5a6068'], boss: 8, price: 3000 },
  { id: 'boss-twins', name: _L('Близнецы: чёрное золото'), colors: ['#c9a227', '#121214'], boss: 7, price: 3500 },
  { id: 'boss-ghost', name: _L('Ghost: дым'), colors: ['#f4f2ec', '#8a8f99'], boss: 6, price: 4000 },
  { id: 'boss-viper', name: _L('Viper: змеиная кожа'), colors: ['#16a058', '#0b4d33'], boss: 5, price: 4500 },
  { id: 'boss-senator', name: _L('Senator: золотая нить'), colors: ['#c9a227', '#f4f2ec'], boss: 4, price: 5000 },
  { id: 'boss-jackal', name: _L('Jackal: броня'), colors: ['#ffb21f', '#2a2a2e'], boss: 3, price: 5500 },
  { id: 'boss-hollywood', name: _L('Hollywood: 70-е'), colors: ['#ff8a1a', '#c9a227'], boss: 2, price: 6000 },
  { id: 'boss-diablo', name: _L('El Diablo: адское пламя'), colors: ['#e8202a', '#1a0606'], boss: 1, price: 8000 },
  { id: 'pinstripe', name: _L('Тонкая полоса'), colors: ['#c9a227', '#f4f2ec'] },
];

function drawVinyl(ctx, vinyl) {
  const [primary, accent] = vinyl.colors;
  function fill(color, points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    points.slice(1).forEach((p) => ctx.lineTo(...p));
    ctx.closePath();
    ctx.fill();
  }
  function stripe(x, y, w, h, color, skew = 25) {
    fill(color, [[x, y], [x + w, y], [x + w - skew, y + h], [x - skew, y + h]]);
  }
  switch (vinyl.id) {
    case 'apex':
      fill(primary, [[0, 92], [230, 75], [323, 22], [512, 22], [454, 60], [339, 63], [242, 108], [0, 111]]);
      fill(accent, [[0, 116], [265, 109], [388, 73], [493, 65], [440, 90], [275, 124], [0, 124]]);
      break;
    case 'oscillate':
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = i % 2 ? primary : accent; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(3, 91 + i * 9);
        ctx.bezierCurveTo(170, 84 + i * 10, 223, 22 + i * 8, 304, 29 + i * 9);
        ctx.bezierCurveTo(390, 36 + i * 9, 409, 70 + i * 9, 508, 44 + i * 9);
        ctx.stroke();
      }
      break;
    case 'cinder':
      fill(accent, [[0, 26], [102, 47], [174, 38], [299, 71], [250, 72], [415, 99], [512, 103], [368, 112], [186, 90], [231, 88], [72, 78], [0, 101]]);
      fill(primary, [[0, 54], [124, 54], [231, 73], [171, 76], [328, 103], [202, 104], [65, 82], [0, 92]]);
      stripe(355, 73, 50, 5, primary, 4); stripe(415, 89, 70, 4, accent, 4);
      break;
    case 'whiteout':
      for (let i = 0; i < 11; i++) {
        const x = 11 + i * 46, y = 36 + (i * 17) % 55;
        stripe(x, y, 34, 8, i % 3 ? primary : accent, 8);
        stripe(x + 18, y + 12, 24, 6, accent, 6);
        stripe(x - 8, 107, 40, 4, primary, 5);
      }
      break;
    case 'redline':
      fill(primary, [[0, 81], [266, 81], [353, 30], [512, 30], [512, 49], [361, 49], [275, 105], [0, 105]]);
      fill(accent, [[0, 70], [256, 70], [344, 17], [512, 17], [512, 23], [347, 23], [259, 77], [0, 77]]);
      break;
    case 'pitlane':
      fill(accent, [[0, 50], [137, 50], [221, 80], [512, 80], [512, 115], [214, 115], [129, 85], [0, 85]]);
      for (let i = 0; i < 7; i++) {
        stripe(17 + i * 31, 50 + Math.max(0, i - 3) * 7, 18, 16, primary, 10);
        stripe(36 + i * 31, 66 + Math.max(0, i - 3) * 7, 18, 16, primary, 10);
      }
      stripe(246, 106, 266, 9, primary, 10);
      break;
    case 'night-market':
      fill(primary, [[0, 111], [261, 88], [328, 21], [346, 21], [280, 99], [0, 119]]);
      fill(accent, [[73, 91], [238, 74], [328, 14], [338, 14], [254, 82], [73, 98]]);
      for (let i = 0; i < 5; i++) stripe(358 + i * 29, 29 + i * 9, 13, 29, i % 2 ? accent : primary, 25);
      break;
    case 'sandstorm':
      fill(accent, [[0, 106], [135, 54], [201, 75], [323, 30], [512, 11], [512, 89], [307, 99], [224, 123], [145, 96]]);
      fill(primary, [[0, 104], [135, 44], [199, 64], [311, 25], [512, 11], [512, 35], [322, 52], [200, 97], [133, 74]]);
      stripe(353, 69, 159, 8, primary, 8);
      break;
    case 'flames':
      ctx.save(); ctx.translate(512, 0); ctx.scale(-1, 1); // flames start at the front wheel and lick backwards
      for (let k = 0; k < 7; k++) { const y = 70 + k * 7, len = 260 + Math.sin(k * 1.7) * 70;
        ctx.fillStyle = k % 2 ? primary : accent; ctx.beginPath(); ctx.moveTo(0, y - 10); ctx.bezierCurveTo(len * .5, y - 30, len * .8, y - 10, len, y - 22); ctx.bezierCurveTo(len * .82, y + 2, len * .6, y + 14, 0, y + 16); ctx.fill(); }
      ctx.restore();
      break;
    case 'twin':
      ctx.fillStyle = accent; ctx.fillRect(0, 54, 512, 14); ctx.fillRect(0, 76, 512, 14); ctx.fillStyle = primary; ctx.fillRect(0, 50, 512, 3); ctx.fillRect(0, 92, 512, 3);
      break;
    case 'checker':
      for (let x = 0; x < 15; x++) for (let y = 0; y < 4; y++) { const fade = 1 - x / 15; if (((x * 7 + y * 13) % 10) / 10 > fade + .2) continue; ctx.fillStyle = (x + y) % 2 ? accent : primary; ctx.fillRect(x * 14, 60 + y * 14, 14, 14); }
      ctx.fillStyle = accent; ctx.fillRect(0, 116, 512, 4);
      break;
    case 'bolt':
      fill(primary, [[30, 60], [230, 48], [200, 72], [420, 60], [180, 110], [215, 86], [20, 98]]);
      ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(30, 60); ctx.lineTo(230, 48); ctx.lineTo(200, 72); ctx.lineTo(420, 60); ctx.lineTo(180, 110); ctx.lineTo(215, 86); ctx.lineTo(20, 98); ctx.closePath(); ctx.stroke();
      break;
    case 'tiger':
      ctx.fillStyle = primary; ctx.fillRect(0, 40, 512, 84);
      for (let k = 0; k < 14; k++) { const x = 14 + k * 36; fill(accent, [[x, 40], [x + 22, 40], [x + 8 + (k % 3) * 6, 92], [x - 4, 74]]); fill(accent, [[x + 10, 124], [x + 24, 124], [x + 16, 96]]); }
      break;
    case 'camo':
      for (let k = 0; k < 70; k++) { ctx.fillStyle = [primary, accent, '#3a3d42'][k % 3]; const x = (k * 97) % 512, y = 34 + ((k * 53) % 90); ctx.beginPath(); ctx.ellipse(x, y, 18 + (k % 5) * 6, 9 + (k % 4) * 3, (k % 7) * .4, 0, 7); ctx.fill(); }
      break;
    case 'sakura':
      ctx.strokeStyle = '#5a3a2e'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 120); ctx.bezierCurveTo(120, 90, 160, 60, 300, 52); ctx.stroke();
      for (let k = 0; k < 40; k++) { const x = 20 + ((k * 61) % 470), y = 40 + ((k * 37) % 80), r = 5 + (k % 3) * 2; ctx.fillStyle = k % 4 ? primary : accent;
        for (let j = 0; j < 5; j++) { const a = j * 1.2566 + k; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, r * .8, r * .5, a, 0, 7); ctx.fill(); } }
      break;
    case 'circuit':
      ctx.strokeStyle = primary; ctx.lineWidth = 3; ctx.fillStyle = primary;
      for (let k = 0; k < 16; k++) { let x = 0, y = 46 + (k * 5) % 76; ctx.beginPath(); ctx.moveTo(x, y); while (x < 512) { x += 30 + ((k * 13 + x) % 50); ctx.lineTo(x, y); if ((x + k) % 3 === 0) { y += ((k + x) % 2 ? 10 : -10); y = Math.max(40, Math.min(122, y)); ctx.lineTo(x + 10, y); x += 10; } } ctx.stroke(); }
      for (let k = 0; k < 24; k++) { ctx.beginPath(); ctx.arc((k * 89) % 512, 44 + (k * 31) % 78, 4, 0, 7); ctx.fill(); }
      break;
    case 'shark':
      ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.moveTo(512, 62); ctx.quadraticCurveTo(400, 70, 360, 96); ctx.quadraticCurveTo(420, 118, 512, 116); ctx.fill();
      ctx.fillStyle = primary; for (let k = 0; k < 7; k++) { fill(primary, [[372 + k * 20, 82 - k * 2], [382 + k * 20, 96], [392 + k * 20, 81 - k * 2]]); fill(primary, [[372 + k * 20, 112 + k], [382 + k * 20, 98], [392 + k * 20, 113 + k]]); }
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(360, 70, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.arc(360, 70, 4, 0, 7); ctx.fill();
      break;
    case 'sunset': {
      const g = ctx.createLinearGradient(0, 40, 0, 124); g.addColorStop(0, accent); g.addColorStop(1, primary); ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(330, 124, 70, Math.PI, 0); ctx.fill();
      ctx.fillStyle = 'rgba(20,10,30,.9)'; for (let k = 0; k < 6; k++) ctx.fillRect(250, 70 + k * 10, 160, 3 + k);
      ctx.fillStyle = primary; ctx.fillRect(0, 112, 512, 4); ctx.fillStyle = accent; ctx.fillRect(0, 118, 512, 4);
      break; }
    case 'chevron':
      for (let k = 0; k < 9; k++) { const x = 40 + k * 50; fill(k % 2 ? primary : accent, [[x, 50], [x + 26, 50], [x + 52, 84], [x + 26, 118], [x, 118], [x + 26, 84]]); }
      break;
    case 'splatter':
      for (let k = 0; k < 26; k++) { const x = 60 + ((k * 151) % 400), y = 50 + ((k * 43) % 70), r = 4 + (k % 6) * 4; ctx.fillStyle = k % 2 ? primary : accent; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
        for (let j = 0; j < 5; j++) { const a = j * 1.3 + k, d = r + 6 + (j % 3) * 5; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * .6, 2 + (j % 2) * 2, 0, 7); ctx.fill(); } }
      break;
    case 'glitch':
      for (let k = 0; k < 22; k++) { const y = 40 + (k * 17) % 84, x = (k * 131) % 380, w = 40 + (k * 29) % 130; ctx.fillStyle = k % 3 === 0 ? primary : k % 3 === 1 ? accent : '#f4f2ec'; ctx.fillRect(x, y, w, 3 + (k % 4) * 2); }
      break;
    case 'scales':
      for (let y = 44; y < 124; y += 12) for (let x = (y / 12) % 2 ? 0 : 12; x < 512 * Math.min(1, (y - 30) / 60); x += 24) { ctx.fillStyle = (x + y) % 48 ? primary : accent; ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI); ctx.fill(); ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.stroke(); }
      break;
    case 'stars':
      ctx.fillStyle = accent; ctx.fillRect(0, 60, 512, 30); ctx.fillStyle = '#d81e2a'; ctx.fillRect(0, 94, 512, 6); ctx.fillRect(0, 52, 512, 4);
      ctx.fillStyle = primary; for (let k = 0; k < 14; k++) { const cx = 20 + k * 36, cy = 75, r = 9; ctx.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, rr = j % 2 ? r * .45 : r; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } ctx.fill(); }
      break;
    case 'boss-tank': fill(primary, [[300, 30], [512, 22], [512, 70], [330, 64]]); stripe(0, 96, 512, 10, primary, 0); stripe(0, 110, 512, 4, accent, 0); break;
    case 'boss-vee': ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { ctx.strokeStyle = i === 1 ? accent : primary; ctx.lineWidth = 12 - i * 3; ctx.beginPath(); ctx.moveTo(0, 110 - i * 10); ctx.bezierCurveTo(140, 40 + i * 8, 260, 120 - i * 6, 512, 50 + i * 9); ctx.stroke(); } break;
    case 'boss-doc': ctx.strokeStyle = primary; ctx.lineWidth = 2; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(0, 62 + i * 6); ctx.lineTo(512, 58 + i * 6); ctx.stroke(); } ctx.strokeStyle = accent; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 100); ctx.lineTo(512, 96); ctx.stroke(); break;
    case 'boss-twins': fill(accent, [[0, 30], [256, 30], [236, 128], [0, 128]]); fill(primary, [[256, 30], [512, 30], [512, 128], [236, 128]]); stripe(244, 30, 14, 98, '#f4f2ec', 20); break;
    case 'boss-ghost': for (let i = 0; i < 18; i++) { const g = ctx.createRadialGradient(40 + i * 26, 100 - (i % 4) * 8, 2, 40 + i * 26, 100 - (i % 4) * 8, 24 + (i % 3) * 8); g.addColorStop(0, i % 2 ? primary : accent); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 30, 512, 98); } break;
    case 'boss-viper': ctx.fillStyle = accent; ctx.fillRect(0, 50, 512, 60); for (let y = 52; y < 110; y += 10) for (let x = (y / 10) % 2 ? 0 : 10; x < 512; x += 20) { ctx.fillStyle = (x + y) % 40 ? primary : '#c9e06a'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 10, y + 5); ctx.lineTo(x, y + 10); ctx.lineTo(x - 10, y + 5); ctx.fill(); } break;
    case 'boss-senator': ctx.strokeStyle = primary; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 72); ctx.lineTo(512, 72); ctx.stroke(); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 78); ctx.lineTo(512, 78); ctx.stroke(); ctx.fillStyle = primary; ctx.font = 'italic 700 16px Georgia, serif'; ctx.fillText('S', 470, 66); break;
    case 'boss-jackal': for (let x = -40, k = 0; x < 512; x += 36, k++) fill(k % 2 ? primary : accent, [[x, 100], [x + 18, 100], [x + 48, 128], [x + 30, 128]]); fill(accent, [[0, 40], [512, 40], [512, 60], [0, 60]]); break;
    case 'boss-hollywood': for (let i = 0; i < 3; i++) { ctx.fillStyle = [primary, accent, '#f4f2ec'][i]; ctx.beginPath(); ctx.moveTo(0, 60 + i * 12); ctx.lineTo(300, 60 + i * 12); ctx.quadraticCurveTo(360, 60 + i * 12, 400, 30 + i * 12); ctx.lineTo(512, 30 + i * 12); ctx.lineTo(512, 38 + i * 12); ctx.lineTo(404, 38 + i * 12); ctx.quadraticCurveTo(364, 68 + i * 12, 300, 68 + i * 12); ctx.lineTo(0, 68 + i * 12); ctx.fill(); } break;
    case 'boss-diablo': ctx.save(); ctx.translate(512, 0); ctx.scale(-1, 1); for (let k = 0; k < 9; k++) { const y = 66 + k * 7, len = 300 + Math.sin(k * 2.1) * 90; ctx.fillStyle = k % 3 === 0 ? accent : k % 3 === 1 ? primary : '#ff8a1a'; ctx.beginPath(); ctx.moveTo(0, y - 12); ctx.bezierCurveTo(len * .4, y - 40, len * .7, y - 4, len, y - 26); ctx.bezierCurveTo(len * .75, y + 4, len * .5, y + 16, 0, y + 18); ctx.fill(); } ctx.restore(); break;
    case 'pinstripe':
      ctx.strokeStyle = primary; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 70); ctx.lineTo(380, 70); ctx.bezierCurveTo(430, 70, 440, 50, 470, 56); ctx.bezierCurveTo(500, 62, 490, 84, 460, 80); ctx.stroke();
      ctx.strokeStyle = accent; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 76); ctx.lineTo(370, 76); ctx.bezierCurveTo(420, 76, 440, 92, 480, 88); ctx.stroke();
      break;
  }
}

export function vinylPreview(vinyl) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  if (vinyl) drawVinyl(canvas.getContext('2d'), vinyl);
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}

// Project the same artwork onto each model's bounds in car-local space.
export function createVinylSurface() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  texture.anisotropy = 4;
  const active = { value: 0 }, clean = { value: 0 }, base = { value: new THREE.Color(0xffffff) };

  return {
    // no livery: paint the factory stripes and graphics on the doors and bonnet over in the body colour
    setClean(on, hex) { clean.value = on ? 1 : 0; if (hex != null) base.value.set(hex); },
    set(vinyl) {
      active.value = vinyl ? 1 : 0;
      if (!vinyl) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawVinyl(ctx, vinyl);
      // A smaller matching motif runs along the bonnet.
      ctx.save();
      ctx.translate(0, 180);
      ctx.scale(1, 0.52);
      drawVinyl(ctx, vinyl);
      ctx.restore();
      texture.needsUpdate = true;
    },
    attach(root, surfaces, bounds, textured) {
      const inverse = new THREE.Matrix4().copy(root.matrixWorld).invert();
      const size = bounds.getSize(new THREE.Vector3());
      for (const { mesh, material = mesh.material } of surfaces) {
        const transform = new THREE.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld);
        const previous = material.onBeforeCompile;
        const key = material.customProgramCacheKey();
        material.customProgramCacheKey = () => key + (textured ? ':vinyl-texture' : ':vinyl-paint');
        material.onBeforeCompile = function (shader, renderer) {
          previous.call(this, shader, renderer);
          Object.assign(shader.uniforms, {
            owdVinyl: { value: texture }, owdVinylActive: active, owdClean: clean, owdBase: base,
            owdVinylMatrix: { value: transform }, owdVinylMin: { value: bounds.min },
            owdVinylSize: { value: size },
          });
          const varying = 'varying vec3 owdPanel; varying vec3 owdFacing;\n';
          shader.vertexShader = varying + 'uniform mat4 owdVinylMatrix; uniform vec3 owdVinylMin, owdVinylSize;\n' +
            shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
              owdPanel = ((owdVinylMatrix * vec4(position, 1.)).xyz - owdVinylMin) / owdVinylSize;
              owdFacing = normalize(mat3(owdVinylMatrix) * normal);
            `);
          shader.fragmentShader = varying + 'uniform sampler2D owdVinyl; uniform float owdVinylActive; uniform float owdClean; uniform vec3 owdBase;\n' +
            shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
              if (owdClean > 0.5) {
                vec3 fc = normalize(owdFacing);
                bool side = owdPanel.z > 0.04 && owdPanel.z < 0.96 && owdPanel.y > 0.1 && owdPanel.y < 0.6 && abs(fc.x) > 0.5;
                bool top = owdPanel.y > 0.42 && owdPanel.z > 0.62 && fc.y > 0.78 && owdPanel.x > 0.12 && owdPanel.x < 0.88; // bonnet only: rear glass and boot stay as they are
                if (side || top) {
                  vec3 c = diffuseColor.rgb; float l = dot(c, vec3(.2126, .7152, .0722)), lb = dot(owdBase, vec3(.2126, .7152, .0722));
                  vec3 ch = c / max(l, .004), chb = owdBase / max(lb, .004);
                  float diff = length(ch - chb) * 0.35 + abs(log((l + .01) / (lb + .01))) * 0.22;
                  float k = smoothstep(0.18, 0.34, diff) * step(side ? 0.012 : 0.07, l); // tops: leave dark glass alone
                  diffuseColor.rgb = mix(c, owdBase * clamp(l / max(lb, .005), .6, 1.15), k);
                }
              }
              if (owdVinylActive > 0.5) {
                vec3 face = normalize(owdFacing);
                // Keep dark baked details and glass readable beneath the projected graphics.
                float body = 1.;
                ${textured ? `#ifdef USE_MAP
                  body = smoothstep(0.012, 0.045, max(sampledDiffuseColor.r, max(sampledDiffuseColor.g, sampledDiffuseColor.b)));
                #endif` : ''}
                vec4 art = vec4(0.);
                if (owdPanel.z > 0.10 && owdPanel.z < 0.90 && owdPanel.y > 0.32 && owdPanel.y < 0.69 && abs(face.x) > 0.48) {
                  vec2 uv = vec2((owdPanel.z - 0.10) / 0.80, 1. - (owdPanel.y - 0.32) / 0.37);
                  art = texture2D(owdVinyl, vec2(uv.x, uv.y * 0.5));
                  art.a *= smoothstep(0.48, 0.80, abs(face.x));
                } else if (owdPanel.z > 0.73 && owdPanel.x > 0.17 && owdPanel.x < 0.83 && owdPanel.y > 0.42 && face.y > 0.68) {
                  vec2 uv = vec2((owdPanel.z - 0.73) / 0.27, (owdPanel.x - 0.17) / 0.66);
                  art = texture2D(owdVinyl, vec2(uv.x, 1.0 - uv.y * 0.5));
                  art.a *= smoothstep(0.68, 0.90, face.y);
                }
                diffuseColor.rgb = mix(diffuseColor.rgb, art.rgb, art.a * body);
              }
            `);
        };
        material.needsUpdate = true;
      }
    },
  };
}
