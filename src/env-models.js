// Ready-made 3D environment models (Tencent HY 3D + Poly Haven CC0) placed beside the track.
// Placement is planned synchronously while the world is built (so collisions are registered in time);
// the GLB models are streamed in afterwards and cloned into the planned spots.

const B = (name, count, radius, extra = {}) => ({ name, count, radius, solid: true, face: true, near: 6, far: 34, scale: [1, 1], ...extra });
const P = (name, count, radius, extra = {}) => ({ name, count, radius, solid: false, face: false, near: 2, far: 10, scale: [1, 1], ...extra });

// radius = footprint half-diagonal at scale 1 (metres)
const SETS = {
  city: [
    B('office', 3, 10, { far: 40 }), B('apartments', 4, 7), B('store', 3, 10), B('gas2', 1, 15), B('club', 2, 10),
    B('billboard', 2, 12, { near: 8, far: 30 }), P('busstop', 4, 2.8, { face: true, solid: true, near: 2, far: 4 }),
    P('statue', 2, 2, { face: true, solid: true, near: 3, far: 7 }),
    P('palm', 8, 2.5, { scale: [1.6, 2.3], near: 2, far: 6 }),
    P('tree1', 6, 2.5, { scale: [1.5, 1.9], near: 3, far: 8 }), P('tree3', 6, 2, { scale: [1.5, 1.8], near: 3, far: 8 }),
    P('bench', 6, 1, { face: true, near: 1.5, far: 3 }), P('planter', 6, .8, { face: true, near: 1.5, far: 3 }),
    P('hydrant', 8, .6, { near: 1.5, far: 3 }), P('ubox', 6, .5, { near: 2, far: 4 }), P('pbox', 3, .6, { near: 2, far: 4 }), P('trash', 6, 1, { near: 2, far: 5 }),
  ],
  port: [
    B('warehouse', 4, 14, { far: 42 }), B('apartments', 2, 7), B('garage', 2, 14), B('billboard', 1, 12, { near: 8, far: 30 }),
    P('barrier', 14, 1, { near: 1.5, far: 4, face: true, solid: true }), P('trash', 8, 1, { near: 2, far: 6 }),
    P('barrel', 12, .5, { scale: [1.1, 1.3], near: 2, far: 9 }), P('crate', 10, .6, { scale: [1.6, 2.2], near: 2, far: 9 }),
    P('tyre', 10, .4, { scale: [1.3, 1.6], near: 2, far: 8 }), P('pbox', 4, .6, { near: 2, far: 5 }),
    P('ubox', 6, .5, { near: 2, far: 5 }), P('deadtree', 4, 5, { near: 6, far: 18 }),
  ],
  villa: [
    P('palm', 6, 2.5, { scale: [1.7, 2.4], near: 3, far: 16 }),
    P('tree1', 14, 2.5, { scale: [1.6, 2.1], near: 4, far: 22 }), P('tree2', 10, 2.5, { scale: [1.6, 2.1], near: 4, far: 22 }),
    P('tree3', 10, 2, { scale: [1.5, 1.9], near: 4, far: 18 }), P('bigtree', 3, 12, { scale: [.55, .7], near: 10, far: 30 }),
    P('statue', 1, 2, { face: true, solid: true, near: 4, far: 8 }),
    P('shrub', 8, 3, { scale: [1, 1.4], near: 2, far: 14 }), P('bush', 12, 2.5, { scale: [1.1, 1.6], near: 2, far: 14 }),
    P('bench', 4, 1, { face: true, near: 1.5, far: 4 }), P('picnic', 3, 1.9, { near: 3, far: 10 }),
    P('boulder', 8, 1.2, { scale: [1.6, 3.2], near: 3, far: 20, solid: true }),
  ],
  beach: [
    B('diner', 1, 10), B('store', 2, 10),
    P('palm', 14, 2.5, { scale: [1.7, 2.5], near: 2, far: 18 }),
    P('tree1', 6, 2.5, { scale: [1.6, 2], near: 4, far: 18 }), P('tree2', 6, 2.5, { scale: [1.6, 2], near: 4, far: 18 }),
    P('shrub', 6, 3, { scale: [1, 1.4], near: 2, far: 12 }), P('bush', 8, 2.5, { scale: [1.1, 1.5], near: 2, far: 12 }),
    P('bench', 6, 1, { face: true, near: 1.5, far: 4 }), P('picnic', 4, 1.9, { near: 3, far: 10 }), P('tableset', 3, 1, { near: 3, far: 8 }),
    P('statue', 1, 2, { face: true, solid: true, near: 4, far: 8 }),
    P('boulder', 6, 1.2, { scale: [1.6, 3], near: 3, far: 16, solid: true }),
  ],
  desert: [
    B('diner', 2, 10), B('motel', 2, 17), B('billboard', 3, 12, { near: 8, far: 40 }), B('gas', 1, 16), B('gas2', 1, 15), B('garage', 2, 14),
    P('palm', 4, 2.5, { scale: [1.6, 2.2], near: 4, far: 14 }),
    P('quiver', 14, .8, { scale: [1.8, 2.6], near: 4, far: 40 }), P('bush', 14, 2.5, { scale: [1, 1.5], near: 3, far: 40 }),
    P('tyre', 8, .4, { scale: [1.3, 1.6], near: 2, far: 14 }), P('barrel', 6, .5, { scale: [1.1, 1.3], near: 2, far: 12 }),
    P('picnic', 2, 1.9, { near: 3, far: 10 }),
    P('deadtree', 6, 5, { near: 6, far: 40 }), P('boulder', 10, 1.2, { scale: [2, 4], near: 4, far: 45, solid: true }),
  ],
};

export function planEnvModels({ biome, samples, halfWidth, trackPoint, headingAt, clear, addCollision, rand }) {
  const set = SETS[biome];
  if (!set) return [];
  const plan = [];
  for (const spec of set) {
    let placed = 0;
    for (let attempt = 0; attempt < spec.count * 14 && placed < spec.count; attempt++) {
      const i = Math.floor(rand() * samples);
      if (i < 60 || i > samples - 60) continue; // keep the start grid clear
      const scale = spec.scale[0] + rand() * (spec.scale[1] - spec.scale[0]);
      const r = spec.radius * scale, side = rand() < .5 ? 1 : -1;
      const off = halfWidth + r + spec.near + rand() * (spec.far - spec.near);
      const point = trackPoint(i, side * off);
      if (!clear(point, r)) continue;
      const road = trackPoint(i, 0);
      const rot = spec.face ? Math.atan2(road.x - point.x, road.z - point.z) : rand() * Math.PI * 2;
      const hold = spec.solid ? r * .75 : Math.min(.7, r * .3);
      addCollision(point, 0, hold, hold);
      plan.push({ name: spec.name, x: point.x, z: point.z, rot, scale });
      placed++;
    }
  }
  return plan;
}

export function spawnEnvModels(plan, load, scene, shadows) {
  const names = [...new Set(plan.map((p) => p.name))];
  for (const name of names) {
    load('env-' + name).then((model) => {
      for (const p of plan) {
        if (p.name !== name) continue;
        const o = model.clone(true);
        o.position.set(p.x, 0, p.z); o.rotation.y = p.rot; o.scale.setScalar(p.scale);
        o.traverse((c) => { if (c.isMesh) { c.castShadow = shadows; c.receiveShadow = shadows; c.frustumCulled = true; } });
        o.updateMatrixWorld(true); o.matrixAutoUpdate = false;
        scene.add(o);
      }
    }).catch((e) => console.warn('env model failed', name, e));
  }
}

// --- sky: a 3D sun and fluffy clouds that travel with the camera -------------------------------
export function createSkyProps({ load, scene, THREE, sunDir, night, time, rand }) {
  const group = new THREE.Group(); group.renderOrder = -5; scene.add(group);
  const clouds = [], cloudMats = [];
  let sunObj = null;
  const unlit = (m, keepLight) => {
    m.fog = false; m.depthWrite = !!keepLight;
    if (!keepLight) { m.toneMapped = false; }
    return m;
  };
  if (!night) load('env-sun').then((model) => {
    const o = model.clone(true);
    o.traverse((c) => { if (c.isMesh) { const map = c.material.map; c.material = new THREE.MeshBasicMaterial({ map, color: time === 'noon' ? 0xffffff : 0xffc07a, fog: false, toneMapped: false }); c.renderOrder = -6; } });
    const d = sunDir.clone().normalize();
    o.position.copy(d.multiplyScalar(1250)); o.scale.setScalar(time === 'noon' ? 3.4 : 4.8);
    o.lookAt(0, 0, 0); o.translateY(-20 * o.scale.y); // model pivot is at its base, centre the disc on the direction
    sunObj = o; group.add(o);
  }).catch(() => {});
  load('env-cloud').then((model) => {
    const count = 18;
    for (let i = 0; i < count; i++) {
      const o = model.clone(true);
      o.traverse((c) => { if (c.isMesh) { c.material = unlit(c.material.clone(), true); cloudMats.push(c.material); c.castShadow = false; c.receiveShadow = false; } });
      const a = (i / count) * Math.PI * 2 + (rand() - .5) * .3, r = 950 + rand() * 450;
      o.position.set(Math.cos(a) * r, 220 + rand() * 260, Math.sin(a) * r);
      o.rotation.y = rand() * Math.PI * 2; o.scale.set(6 + rand() * 5, 3 + rand() * 3, 6 + rand() * 5);
      clouds.push(o); group.add(o);
    }
    tint(lastKind);
  }).catch(() => {});
  let lastKind = 'clear';
  function tint(kind) {
    const grey = kind === 'overcast' || kind === 'rain';
    const col = night ? 0x3a4458 : grey ? 0x8a93a0 : time === 'dusk' ? 0xffd2b0 : time === 'dawn' ? 0xffe2cc : 0xffffff;
    for (const m of cloudMats) { m.color.setHex(col); if (m.emissive) { m.emissive.setHex(col); m.emissiveIntensity = night ? .15 : grey ? .35 : .55; } }
    clouds.forEach((o, i) => { o.visible = kind !== 'fog' && kind !== 'dust' && (grey || i % 3 !== 0); });
    if (sunObj) sunObj.visible = kind === 'clear';
  }
  return {
    update(cameraPosition, kind) {
      group.position.copy(cameraPosition);
      if (kind !== lastKind || (sunObj && sunObj.visible !== (kind === 'clear'))) { lastKind = kind; tint(kind); }
    },
  };
}
