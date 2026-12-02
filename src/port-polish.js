import * as THREE from 'three';

export function addPortPolish({ samples, curvature, halfWidth, trackPoint, headingAt, transform, canPlace, lamps, groundAt, concrete, put, canvasTex, weather, scene, addBarrier }) {
  const steel = () => new THREE.MeshStandardMaterial({ color: 0x495359, roughness: .67, metalness: .31 });
  const fence = () => new THREE.MeshStandardMaterial({
    map: canvasTex(32, 32, (c, w, h) => {
      c.strokeStyle = '#959995';
      c.lineWidth = 2.5;
      c.beginPath();
      for (const offset of [-w, 0, w]) {
        c.moveTo(offset, 0);
        c.lineTo(offset + w, h);
        c.moveTo(offset + w, 0);
        c.lineTo(offset, h);
      }
      c.stroke();
    }, true),
    alphaTest: .48, side: THREE.DoubleSide, roughness: .74,
  });
  const hazard = () => new THREE.MeshStandardMaterial({
    map: canvasTex(128, 64, (c, w, h) => {
      c.fillStyle = '#cc9136';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#262c30';
      for (let x = -h; x < w; x += 32) {
        c.beginPath();
        c.moveTo(x, h);
        c.lineTo(x + 14, h);
        c.lineTo(x + h + 14, 0);
        c.lineTo(x + h, 0);
        c.fill();
      }
    }),
    roughness: .87,
  });

  for (const fraction of [.018, .16, .28, .41, .55, .69, .82, .92]) {
    const anchor = Math.round(fraction * samples.length);
    for (const [side, offset] of [[1, 0], [-1, 7]]) {
      const index = [0, 8, -8, 17, -17, 27, -27].map(shift => anchor + offset + shift).find(i =>
        curvature[i] < .095 && canPlace(trackPoint(i, side * (halfWidth + 5.8)), 1, 7));
      if (index === undefined) continue;
      const point = trackPoint(index, side * (halfWidth + 5.8));
      const angle = headingAt(index);
      const frame = transform(point.x, .10, point.z, angle);
      const box = (key, material, w, h, d, x, y, z) =>
        put('port-' + key, material, new THREE.BoxGeometry(w, h, d).translate(x, y, z), frame);

      for (const z of [-4.65, 4.65]) {
        addBarrier(point.x + Math.sin(angle) * z, point.z + Math.cos(angle) * z, angle, .28, 2.4);
        box('concrete', concrete, .56, .86, 4.8, 0, .44, z);
        box('steel', steel, .13, .11, 4.8, 0, 2.69, z);
        const mesh = new THREE.PlaneGeometry(4.8, 1.8);
        const uv = mesh.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 12, uv.getY(i) * 4);
        mesh.rotateY(Math.PI / 2).translate(0, 1.78, z);
        put('port-fence-accent', fence, mesh, frame);
      }
      for (const z of [-7.05, -2.25, 2.25, 7.05]) {
        box('steel', steel, .22, 2.86, .22, 0, 1.43, z);
      }
      box('steel', steel, .22, .24, 4.65, 0, 2.80, 0);
      box('hazard-accent', hazard, .11, .47, 4.45, -side * .16, 2.80, 0);
      box('concrete', concrete, .65, .54, 1.55, -side * .9, .28, -1.75);
      box('hazard-accent', hazard, .06, .28, 1.25, -side * 1.24, .32, -1.75);
    }
  }

  const patchMap = canvasTex(64, 128, (c, w, h) => {
    const gradient = c.createRadialGradient(0, 0, .12, 0, 0, 1);
    gradient.addColorStop(0, 'rgba(255,255,255,.86)');
    gradient.addColorStop(.59, 'rgba(255,255,255,.53)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    c.translate(w / 2, h / 2);
    c.scale(w / 2, h / 2);
    c.fillStyle = gradient;
    c.fillRect(-1, -1, 2, 2);
  });
  const overlay = (color, opacity, blending = THREE.NormalBlending) =>
    new THREE.MeshBasicMaterial({ color, map: patchMap, opacity, blending, transparent: true, depthWrite: false, toneMapped: false });
  const repair = overlay(0x181c21, .30);
  const puddle = weather.addWetMaterial(overlay(0x657988, .43));
  const amber = overlay(0xffac54, .27, THREE.AdditiveBlending);
  const shine = weather.addWetMaterial(overlay(0xffac5a, .57, THREE.AdditiveBlending));
  const mark = (key, material, x, z, y, angle, width, length) =>
    put('port-' + key + '-accent', () => material, new THREE.PlaneGeometry(width, length).rotateX(-Math.PI / 2), transform(x, y, z, angle));

  for (let i = 12; i < samples.length; i += 19) {
    if (curvature[i] > .14) continue;
    const side = i % 2 ? 1 : -1;
    const { x, z } = trackPoint(i, side * (halfWidth - 1.9 - i % 5 * .83));
    const angle = headingAt(i);
    mark('repairs', repair, x, z, .044, angle, 1.1 + (i % 7) * .24, 2.2 + i % 6);
    mark('rainwater', puddle, x, z, .047, angle - .22, 1.5 + (i % 3) * .48, 3.7 + i % 7);
  }

  const lights = new Set();
  for (const lamp of lamps) {
    const floor = groundAt(lamp.x, lamp.z);
    if (floor !== .03 && floor !== .37) continue;
    const key = Math.round(lamp.x / 6) + ',' + Math.round(lamp.z / 6);
    if (lights.has(key)) continue;
    lights.add(key);
    let nearest = 0, distance = Infinity;
    for (let i = 0; i < samples.length; i += 3) {
      const current = (samples[i].x - lamp.x) ** 2 + (samples[i].z - lamp.z) ** 2;
      if (current < distance) { nearest = i; distance = current; }
    }
    const angle = floor === .03 ? headingAt(nearest) : 0;
    mark('lamp-pools', amber, lamp.x, lamp.z, floor + .019, angle, 10, 12);
    mark('lamp-reflections', shine, lamp.x, lamp.z, floor + .022, angle, 3.2, 17);
  }

  // Keep the lighting cost constant regardless of the number of visible lamp posts.
  const nearby = Array.from({ length: 2 }, () => new THREE.PointLight(0xffbd77, 0, 32, 2));
  scene.add(...nearby);
  return (x, z) => {
    let first = null, second = null, a = 32 ** 2, b = a;
    for (const lamp of lamps) {
      const d = (lamp.x - x) ** 2 + (lamp.z - z) ** 2;
      if (d < a) {
        second = first; b = a;
        first = lamp; a = d;
      } else if (d < b) {
        second = lamp; b = d;
      }
    }
    if (first) nearby[0].position.copy(first);
    if (second) nearby[1].position.copy(second);
    nearby[0].intensity = 310 * (1 - a / 1024);
    nearby[1].intensity = 310 * (1 - b / 1024);
  };
}
