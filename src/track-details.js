import * as THREE from 'three';

const DISTRICT_DETAILS = {
  railyard: { label: 'WEST RAIL FREIGHT', accent: 0xc78949, rail: 0x66686a },
  spillway: { label: 'ARDO WATER DISTRICT', accent: 0x587e73, rail: 0x8c948a },
  pier: { label: 'PACIFIC PIER', accent: 0x488b91, rail: 0xa9b2a7 },
  downtown: { label: 'CIVIC CENTER', accent: 0x2d7794, rail: 0x607785 },
  port: { label: 'ARDO TERMINAL', accent: 0xdb8b36, rail: 0x5e666b },
  hills: { label: 'MIRADOR OVERLOOK', accent: 0x2c715d, rail: 0xc3c6bf },
  highway: { label: 'US 101 · BADLANDS', accent: 0xae6534, rail: 0x929998 },
  vista: { label: 'VISTA AFTER DARK', accent: 0xed439a, rail: 0x594966 },
};

export function addTrackDetails({ district, night, scene, samples, curvature, halfWidth, segmentLength, trackPoint, headingAt, clearVerge, put, transform, canvasTex, noOutline }) {
  const { label, accent, rail } = DISTRICT_DETAILS[district];
  const materials = {
    alloy: () => new THREE.MeshStandardMaterial({ color: rail, roughness: .58, metalness: .36 }),
    steel: () => new THREE.MeshStandardMaterial({ color: 0x253039, roughness: .74 }),
    accent: () => new THREE.MeshStandardMaterial({ color: accent, roughness: .63, emissive: accent, emissiveIntensity: night ? .18 : 0 }),
    white: () => new THREE.MeshStandardMaterial({ color: 0xcac7b5, roughness: .9 }),
    amber: () => new THREE.MeshBasicMaterial({ color: 0xfbc162 }),
    coast: () => new THREE.MeshStandardMaterial({ color: 0xa49d89, roughness: .96 }),
    sandstone: () => new THREE.MeshStandardMaterial({ color: 0xbb8255, roughness: 1, flatShading: true }),
    wet: () => new THREE.MeshStandardMaterial({ color: 0x222c39, roughness: .31, metalness: .22, transparent: true, opacity: .62, depthWrite: false }),
  };
  const box = (key, frame, w, h, d, x, y, z) => put('detail-' + key, materials[key], new THREE.BoxGeometry(w, h, d).translate(x, y, z), frame);
  const frameAt = (i, offset) => {
    const point = trackPoint(i, offset);
    return transform(point.x, 0, point.z, headingAt(i));
  };

  const arrow = new THREE.Shape();
  arrow.moveTo(-.12, -1.05);
  arrow.lineTo(.12, -1.05);
  arrow.lineTo(.12, .18);
  arrow.lineTo(.42, .18);
  arrow.lineTo(0, 1.08);
  arrow.lineTo(-.42, .18);
  arrow.lineTo(-.12, .18);
  arrow.closePath();
  const laneArrow = new THREE.ShapeGeometry(arrow).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, .042, 0);
  const spacing = Math.max(1, Math.round(23 / segmentLength));
  let lastBend = -100;
  for (let i = 35; i < samples.length - 30; i += spacing) {
    if (curvature[i] < .065 && i % (spacing * 4) === 35 % (spacing * 4)) {
      put('detail-white', materials.white, laneArrow.clone(), frameAt(i, -halfWidth * .68));
      put('detail-white', materials.white, laneArrow.clone().rotateY(Math.PI), frameAt(i, halfWidth * .68));
    }
    for (const side of [-1, 1]) {
      const shoulder = frameAt(i, side * (halfWidth + .30));
      box('steel', shoulder, .35, .11, .58, 0, .40, 0);
      box('amber', shoulder, .21, .045, .22, 0, .48, -.12);
    }
    if (curvature[i] > .19 && i - lastBend > spacing * 3) {
      lastBend = i;
      const ahead = (i + 18) % samples.length;
      const direction = Math.sign(Math.sin(headingAt(ahead) - headingAt(i))) || 1;
      addChevron(i - spacing * .43, direction);
      addChevron(i + spacing * .57, direction);
    }
    if (night && district !== 'port' && i % (spacing * 3) === 35 % (spacing * 3)) {
      const shape = new THREE.CircleGeometry(1, 9).rotateX(-Math.PI / 2);
      shape.scale(1.1 + .11 * (i % 4), 1, 2.5 + .2 * (i % 7));
      shape.translate(0, .039, 0);
      put('detail-wet', materials.wet, shape, frameAt(i, (i % 3 - 1) * 3.6 + 1.1));
    }
  }

  function addChevron(index, direction) {
    const frame = frameAt(index, direction * (halfWidth + 1.6));
    box('alloy', frame, .10, 1.23, .10, 0, .97, 0);
    box('steel', frame, 1.5, .58, .10, 0, 1.66, 0);
    for (const tilt of [-1, 1]) {
      const stripe = new THREE.BoxGeometry(.56, .13, .025);
      stripe.rotateZ(tilt * .55 * direction).translate(0, 1.66 + tilt * .135, -.065);
      put('detail-amber', materials.amber, stripe, frame);
    }
  }

  const boardMap = canvasTex(384, 88, (c, w, h) => {
    c.fillStyle = '#121b21'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#' + accent.toString(16).padStart(6, '0'); c.fillRect(0, 0, 12, h);
    c.strokeStyle = '#95a4a9'; c.lineWidth = 2; c.strokeRect(18, 8, w - 27, h - 16);
    c.fillStyle = '#e8e8dd'; c.font = 'bold 27px sans-serif'; c.textAlign = 'center'; c.fillText(label, w / 2 + 6, 54);
  });
  const boardMaterial = noOutline(new THREE.MeshBasicMaterial({ map: boardMap }));
  for (const fraction of [.06, .32, .68, .88]) {
    const anchor = Math.round(fraction * samples.length);
    let verge = null;
    for (const shift of [0, 15, -15, 30, -30, 45]) {
      for (const side of [-1, 1]) {
        const index = anchor + shift;
        const offset = side * (halfWidth + 4);
        if (curvature[index] < .16 && clearVerge(trackPoint(index, offset), 2, 3)) {
          verge = { index, offset, side };
          break;
        }
      }
      if (verge) break;
    }
    if (!verge) continue;
    const { index, offset, side } = verge, frame = frameAt(index, offset);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(3.65, .83), boardMaterial);
    board.rotateY(Math.PI);
    board.position.set(0, 2.62, -.075);
    const mount = new THREE.Group();
    mount.add(board);
    mount.applyMatrix4(frame);
    scene.add(mount);
    for (const x of [-1.6, 1.6]) box('alloy', frame, .12, 2.8, .12, x, 1.75, 0);
    box('steel', frame, 3.75, .92, .13, 0, 2.62, 0);

    if (district === 'port') {
      for (const z of [2, 3.7, 5.4]) {
        box('steel', frame, .33, 1.04, .33, 0, .86, z);
        box('accent', frame, .35, .24, .35, 0, 1.18, z);
      }
    } else if (district === 'hills') {
      for (const z of [-4, -1.7, 1.7, 4]) box('coast', frame, .25, .96, .35, 0, .85, z);
      box('alloy', frame, .12, .19, 8.5, 0, 1.17, 0);
      box('alloy', frame, .10, .11, 8.5, 0, .83, 0);
    } else if (district === 'highway') {
      for (const [x, z, radius] of [[side * .6, 3, .55], [side * 1.0, 4, .72], [side * .45, 5, .38]]) {
        put('detail-sandstone', materials.sandstone, new THREE.DodecahedronGeometry(radius, 0).scale(1.2, .7, .9).translate(x, .55, z), frame);
      }
      box('alloy', frame, .17, .26, 8.2, -side * .6, 1.0, 0);
      for (const z of [-3.7, 0, 3.7]) box('steel', frame, .13, .72, .17, -side * .6, .71, z);
    } else {
      for (const z of [-2.8, 2.8]) {
        box('steel', frame, .62, .30, .78, 0, .5, z);
        box('alloy', frame, .32, 1.8, .38, 0, 1.5, z);
        box('accent', frame, .35, .42, .40, 0, 2.2, z);
      }
    }
  }
}
