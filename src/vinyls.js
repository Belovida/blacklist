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
  const active = { value: 0 };

  return {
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
            owdVinyl: { value: texture }, owdVinylActive: active,
            owdVinylMatrix: { value: transform }, owdVinylMin: { value: bounds.min },
            owdVinylSize: { value: size },
          });
          const varying = 'varying vec3 owdPanel; varying vec3 owdFacing;\n';
          shader.vertexShader = varying + 'uniform mat4 owdVinylMatrix; uniform vec3 owdVinylMin, owdVinylSize;\n' +
            shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
              owdPanel = ((owdVinylMatrix * vec4(position, 1.)).xyz - owdVinylMin) / owdVinylSize;
              owdFacing = normalize(mat3(owdVinylMatrix) * normal);
            `);
          shader.fragmentShader = varying + 'uniform sampler2D owdVinyl; uniform float owdVinylActive;\n' +
            shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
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
