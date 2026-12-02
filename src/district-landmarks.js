import * as THREE from 'three';

const LANDMARKS = {
  railyard: { halfWidth: 4, halfLength: 24, anchors: [.22, .44, .68], solidWidth: 3.4, solidLength: 22 },
  spillway: { halfWidth: 8, halfLength: 32, anchors: [.18, .50, .76], solidWidth: 0, solidLength: 0 },
  pier: { halfWidth: 14, halfLength: 12, anchors: [.53, .38, .66], solidWidth: 8, solidLength: 4 },
};

export function addDistrictLandmark({ district, samples, halfWidth, trackPoint, headingAt, clear, addCollision, transform, put }) {
  const layout = LANDMARKS[district];
  if (!layout) return;
  let site;
  const spacing = Math.hypot(layout.halfWidth, layout.halfLength);
  for (const anchor of layout.anchors) {
    for (const offset of [halfWidth + spacing + 8, halfWidth + spacing + 27, halfWidth + spacing + 44]) {
      for (const side of [1, -1]) {
        const index = Math.floor(anchor * samples);
        const point = trackPoint(index, side * offset);
        if (!clear(point, spacing)) continue;
        site = { point, angle: headingAt(index) };
        break;
      }
      if (site) break;
    }
    if (site) break;
  }
  if (!site) return;
  const { point, angle } = site;
  const frame = transform(point.x, 0, point.z, angle);
  const material = (color, roughness = .78) => () => new THREE.MeshStandardMaterial({ color, roughness });
  const steel = material(0x424951), concrete = material(0xb7ac95), red = material(0xa13e2d), amber = material(0xddae65);
  const mesh = (key, mat, geometry) => put('district-landmark-' + key, mat, geometry, frame);
  const box = (key, mat, w, h, d, x, y, z) => mesh(key, mat, new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  if (layout.solidWidth) addCollision(point, angle, layout.solidWidth, layout.solidLength);

  if (district === 'railyard') {
    for (const x of [-1.2, 1.2]) box('steel', steel, .18, .18, 48, x, .18, 0);
    for (let z = -23; z <= 23; z += 2) box('tie', concrete, 3.1, .12, .38, 0, .09, z);
    for (const z of [-12, 12]) {
      const cargo = z < 0 ? red : amber;
      box(z < 0 ? 'red' : 'amber', cargo, 3.4, 4.2, 21, 0, 2.9, z);
      box('steel', steel, 3.62, .22, 21.1, 0, 5.07, z);
      for (const side of [-1, 1]) {
        for (let dz = -8; dz <= 8; dz += 4) box('steel', steel, .12, 4, .12, side * 1.73, 2.9, z + dz);
        for (const dz of [-7, 7]) box('steel', steel, .36, .72, .76, side * 1.03, .52, z + dz);
      }
    }
  } else if (district === 'spillway') {
    box('concrete', concrete, 15.4, .24, 64, 0, .09, 0);
    box('water', material(0x687c72, .25), 8.6, .018, 62, 0, .226, 0);
    for (const side of [-1, 1]) {
      const bank = new THREE.BoxGeometry(2.8, .25, 64).rotateZ(side * .31).translate(side * 5.6, .65, 0);
      mesh('concrete', concrete, bank);
      box('steel', steel, .10, .10, 64, side * 7.4, 1.14, 0);
      for (let z = -30; z <= 30; z += 5) box('steel', steel, .15, .92, .15, side * 7.4, .7, z);
    }
  } else {
    const y = 13.8;
    mesh('steel', steel, new THREE.TorusGeometry(10.1, .17, 5, 32).translate(0, y, 0));
    mesh('cream', concrete, new THREE.TorusGeometry(9.3, .09, 5, 32).translate(0, y, 0));
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      const spoke = new THREE.BoxGeometry(.12, 10, .12).translate(0, 5, 0).rotateZ(a).translate(0, y, 0);
      mesh('steel', steel, spoke);
      const x = -Math.sin(a) * 10.1, gondolaY = y + Math.cos(a) * 10.1 - .7;
      box(i % 2 ? 'red' : 'amber', i % 2 ? red : amber, 1.45, .7, 1.05, x, gondolaY, 0);
    }
    for (const s of [-1, 1]) {
      mesh('cream', concrete, new THREE.BoxGeometry(.6, 15.2, .55).rotateZ(s * .42).translate(-s * 3.1, 6.9, 0));
    }
    box('cream', concrete, 16, .38, 6, 0, .2, 0);
  }
}
