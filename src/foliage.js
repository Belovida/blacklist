import * as THREE from 'three';

export function createFoliage({ put, mobile, night, coastal }) {
  const bark = () => new THREE.MeshStandardMaterial({ color: night ? 0x392b2c : 0x6c5141, roughness: .96 });
  const leaves = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide });
  const leafColors = night ? [0x243837, 0x435a48, 0x66725b] : coastal ? [0x38473c, 0x687451, 0x92916a] : [0x37453c, 0x626b48, 0x969061];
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
