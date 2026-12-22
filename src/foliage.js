import * as THREE from 'three';
import { windy } from './nature.js';

export function createFoliage({ put, mobile, night, coastal, biome = 'city' }) {
  const bark = () => windy(new THREE.MeshStandardMaterial({ color: night ? 0x392b2c : 0x6c5141, roughness: .96 }), .34);
  const leaves = () => windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide }), .34);
  // leaf colours follow the region: lush hills, dusty desert, sooty docks, park trees downtown
  const LEAF = { city: [0x2f4636, 0x4f7244, 0x86a35a], villa: [0x2b4a2c, 0x4f7c3c, 0x9bb85e], beach: [0x2f4f3a, 0x5d8448, 0xa6bb6a], desert: [0x4f5236, 0x7f7f4f, 0xb0a676], port: [0x323c34, 0x525d45, 0x7b8262] };
  const leafColors = night ? (LEAF[biome] || LEAF.city).map((c) => new THREE.Color(c).multiplyScalar(.55).getHex()) : coastal && biome === 'city' ? [0x38473c, 0x687451, 0x92916a] : (LEAF[biome] || LEAF.city);
  const palette = leafColors.map((color) => new THREE.Color(color));
  const up = new THREE.Vector3(0, 1, 0);
  function branch(frame, start, end, bottom, top) {
    const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
    const axis = b.clone().sub(a);
    const geometry = new THREE.CylinderGeometry(top, bottom, axis.length(), 6);
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, axis.normalize()));
    a.lerp(b, .5);
    geometry.translate(a.x, a.y, a.z);
    put('foliage-bark', bark, geometry, frame);
  }
  function colorAttribute(geometry, variant) {
    const p = geometry.attributes.position, n = geometry.attributes.normal;
    const colors = new Float32Array(p.count * 3);
    const color = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const light = Math.max(0, (n.getY(i) + 1) * .5);
      const grain = .5 + .5 * Math.sin(p.getX(i) * 3.5 + p.getZ(i) * 3 + variant);
      color.copy(palette[0]).lerp(palette[1], light * .82 + grain * .15)
        .lerp(palette[2], light * light * (.24 + grain * .31));
      colors.set([color.r, color.g, color.b], i * 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geometry;
  }
  function crown(frame, x, y, z, sx, sy, sz, variant, detail) {
    const geometry = new THREE.IcosahedronGeometry(1, detail);
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
      const rough = 1 + .15 * Math.sin(px * 6 + py * 7 + pz * 5 + variant);
      p.setXYZ(i, px * rough, py * rough, pz * rough);
    }
    geometry.computeVertexNormals();
    colorAttribute(geometry, variant);
    put('foliage-leaves', leaves, geometry.scale(sx, sy, sz).translate(x, y, z), frame);
  }
  function palmBlade(frame, h, lean, turn, length, lift, index) {
    const p = [], uv = [], colors = [], paletteIndex = index % 2;
    const color = palette[1 + paletteIndex];
    function vertex(x, y, z, t, shade) {
      p.push(x, y, z);
      uv.push(.5, t);
      colors.push(color.r * shade, color.g * shade, color.b * shade);
    }
    function shape(t, q) {
      const span = Math.pow(Math.sin(t * Math.PI), .65) * length * .17;
      return [q * span * (q && Math.round(t * 7) % 2 ? .67 : 1),
        lift * Math.sin(t * Math.PI) - t * t * length * .27 - Math.abs(q) * span * .25, t * length];
    }
    for (let k = 0; k < 7; k++) {
      const a = k / 7, b = (k + 1) / 7;
      for (const side of [-1, 1]) {
        vertex(...shape(a, 0), a, 1);
        vertex(...shape(a, side), a, .60);
        vertex(...shape(b, 0), b, 1);
        vertex(...shape(b, 0), b, 1);
        vertex(...shape(a, side), a, .60);
        vertex(...shape(b, side), b, .66);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    put('foliage-leaves', leaves, geometry.rotateY(turn).translate(lean, h, 0), frame);
  }


  const flat = (color) => () => new THREE.MeshStandardMaterial({ color: night ? new THREE.Color(color).multiplyScalar(.6) : color, roughness: .95, flatShading: true });
  const cactusMat = flat(0x5d7a45), joshuaBark = flat(0x7a6a52), joshuaLeaf = flat(0x6f7f48), dryMat = flat(0xb59a62), rockMat = flat(0x9a7656), flowerMats = [flat(0xd8487a), flat(0xf2c14e), flat(0xb070d8), flat(0xf4f0e6)];
  function limb(frame, key, mat, a, b, r) { // capsule-ish segment between two points
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), axis = B.clone().sub(A), len = axis.length();
    const g = new THREE.CylinderGeometry(r, r, len, 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, axis.normalize())); A.lerp(B, .5); g.translate(A.x, A.y, A.z);
    put(key, mat, g, frame); put(key, mat, new THREE.SphereGeometry(r, 8, 5).translate(...b), frame);
  }

  return {
    palm(frame, scale, bias) {
      const h = scale * 8.6, lean = scale * (.42 + bias * .65);
      branch(frame, [0, 0, 0], [lean * .23, h * .45, 0], scale * .37, scale * .25);
      branch(frame, [lean * .23, h * .45, 0], [lean * .68, h * .76, 0], scale * .251, scale * .2);
      branch(frame, [lean * .68, h * .76, 0], [lean, h, 0], scale * .201, scale * .15);
      for (let i = 0; i < 11; i++) {
        const lower = i < 7, t = lower ? i / 7 : (i - 7) / 4;
        const angle = t * 2 * Math.PI + bias + (lower ? 0 : .62);
        palmBlade(frame, h, lean, angle, scale * (lower ? 3.33 + .32 * Math.sin(i + bias) : 2.24),
          scale * (lower ? .62 : 1.08), i);
      }
    },

    // tall narrow Italian cypress (hills)
    cypress(frame, scale, bias) {
      branch(frame, [0, 0, 0], [0, 1.4 * scale, 0], .2 * scale, .16 * scale);
      const g = new THREE.ConeGeometry(1.05 * scale, 8.5 * scale, mobile ? 7 : 10, 4);
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + .25 * Math.sin(y * 1.3 + bias) * (y < 4 * scale ? 1 : .4); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
      g.computeVertexNormals(); colorAttribute(g, bias); put('foliage-leaves', leaves, g.translate(0, 5.3 * scale, 0), frame);
    },
    // round flowering bush (hills / pier gardens) or dry tumble bush (desert)
    bush(frame, scale, bias) {
      crown(frame, 0, .75 * scale, 0, 1.3 * scale, .85 * scale, 1.15 * scale, bias, 0);
      if (biome === 'villa' || biome === 'beach') for (let i = 0; i < 5; i++) { const a = bias * 3 + i * 1.3; put('foliage-flower' + (i % 4), flowerMats[(i + Math.round(bias)) % 4], new THREE.IcosahedronGeometry(.2 * scale, 0).translate(Math.cos(a) * scale, (1 + .3 * Math.sin(i)) * scale, Math.sin(a) * .9 * scale), frame); }
    },
    // saguaro cactus
    cactus(frame, scale, bias) {
      const h = (3.4 + 1.6 * Math.abs(Math.sin(bias * 3))) * scale, r = .33 * scale;
      limb(frame, 'foliage-cactus', cactusMat, [0, 0, 0], [0, h, 0], r);
      const arms = 1 + (Math.round(bias * 10) % 2);
      for (let k = 0; k < arms; k++) {
        const side = k ? -1 : 1, y0 = h * (.38 + .12 * k), a = bias + k * Math.PI, dx = Math.cos(a) * side, dz = Math.sin(a) * side, o = .95 * scale, top = y0 + (1.1 + .5 * k) * scale;
        limb(frame, 'foliage-cactus', cactusMat, [0, y0, 0], [dx * o, y0 + .15 * scale, dz * o], r * .72);
        limb(frame, 'foliage-cactus', cactusMat, [dx * o, y0 + .15 * scale, dz * o], [dx * o, top, dz * o], r * .72);
      }
    },
    // Joshua tree: forked trunk with spiky pom-pom ends
    joshua(frame, scale, bias) {
      const tips = [];
      const grow = (a, dir, len, r, depth) => {
        const b = [a[0] + dir[0] * len, a[1] + dir[1] * len, a[2] + dir[2] * len];
        limb(frame, 'foliage-joshua', joshuaBark, a, b, r);
        if (depth <= 0) { tips.push(b); return; }
        for (const s of [-1, 1]) { const t = bias * 2.3 + depth * 1.7 + s; grow(b, [dir[0] * .4 + Math.cos(t) * .7 * s, .75, dir[2] * .4 + Math.sin(t) * .7 * s], len * .72, r * .75, depth - 1); }
      };
      grow([0, 0, 0], [0, 1, 0], 2.2 * scale, .28 * scale, 2);
      for (const t of tips) { const g = new THREE.IcosahedronGeometry(.55 * scale, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + .5 * (i % 3 === 0)), p.getY(i) * (1 + .6 * (i % 3 === 0)), p.getZ(i) * (1 + .5 * (i % 3 === 0))); g.computeVertexNormals(); put('foliage-joshua-leaf', joshuaLeaf, g.translate(...t), frame); }
    },
    // dry desert scrub
    scrub(frame, scale, bias) {
      for (let i = 0; i < 6; i++) { const a = bias + i * 1.05, l = (.6 + .3 * Math.sin(i * 3 + bias)) * scale; const g = new THREE.ConeGeometry(.08 * scale, l * 1.4, 4).translate(0, l * .7, 0).rotateZ(.5 * Math.cos(a)).rotateX(.5 * Math.sin(a)); put('foliage-dry', dryMat, g, frame); }
      crown(frame, 0, .45 * scale, 0, .7 * scale, .4 * scale, .7 * scale, bias, 0);
    },
    rock(frame, scale) { put('foliage-rock', rockMat, new THREE.DodecahedronGeometry(scale, 0).scale(1.3, .6, 1).translate(0, .35 * scale, 0), frame); },
    // grass tuft: a few crossed blades
    tuft(frame, scale, bias) {
      for (let i = 0; i < 3; i++) { const g = new THREE.PlaneGeometry(.9 * scale, .7 * scale).translate(0, .35 * scale, 0).rotateY(bias + i * 1.05); colorAttribute(g, bias + i); put('foliage-leaves', leaves, g, frame); }
    },
    tree(frame, scale, bias, narrow) {
      if (narrow) {
        branch(frame, [0, 0, 0], [.15 * scale, 4.6 * scale, 0], .22 * scale, .07 * scale);
        for (let i = 0; i < 4; i++) {
          const radius = (1.23 - .19 * i) * scale;
          crown(frame, Math.sin(i + bias) * .23 * scale, (2.75 + i * .99) * scale, .1 * i * scale,
            radius, 1.46 * scale, radius * .79, i + bias, mobile ? 0 : 1);
        }
        return;
      }
      branch(frame, [0, 0, 0], [.20 * scale, 3.36 * scale, 0], .32 * scale, .13 * scale);
      for (let i = 0; i < 5; i++) {
        const angle = i * Math.PI * .4 + bias, length = (1.29 + .27 * Math.sin(i + bias)) * scale;
        const x = Math.cos(angle) * length, z = Math.sin(angle) * length, y = (3.72 + .38 * Math.sin(i * 2 + bias)) * scale;
        branch(frame, [.16 * scale, (2.1 + .08 * i) * scale, 0], [x, y, z], .13 * scale, .05 * scale);
        crown(frame, x, y + .5 * scale, z, 1.25 * scale, .96 * scale, 1.13 * scale, bias + i, mobile ? 0 : 1);
      }
      crown(frame, .22 * scale, 4.79 * scale, .08 * scale, 1.56 * scale, 1.17 * scale, 1.31 * scale, bias, 1);
    },
  };
}
