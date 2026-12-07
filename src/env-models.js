// Ready-made 3D environment models (Tencent HY 3D + Poly Haven CC0) placed beside the track.
// Placement is planned synchronously while the world is built (so collisions are registered in time);
// the GLB models are streamed in afterwards and cloned into the planned spots.

const B = (name, count, radius, extra = {}) => ({ name, count, radius, solid: true, face: true, near: 6, far: 34, scale: [1, 1], ...extra });
const P = (name, count, radius, extra = {}) => ({ name, count, radius, solid: false, face: false, near: 2, far: 10, scale: [1, 1], ...extra });

// radius = footprint half-diagonal at scale 1 (metres)
const SETS = {
  city: [
    B('office', 3, 10, { far: 40 }), B('apartments', 4, 7), B('store', 3, 10),
    P('tree1', 8, 2.5, { scale: [1.5, 1.9], near: 3, far: 8 }), P('tree3', 8, 2, { scale: [1.5, 1.8], near: 3, far: 8 }),
    P('hydrant', 8, .6, { near: 1.5, far: 3 }), P('ubox', 6, .5, { near: 2, far: 4 }), P('trash', 6, 1, { near: 2, far: 5 }),
  ],
  port: [
    B('warehouse', 4, 14, { far: 42 }), B('apartments', 2, 7), B('garage', 2, 14),
    P('barrier', 14, 1, { near: 1.5, far: 4, face: true, solid: true }), P('trash', 8, 1, { near: 2, far: 6 }),
    P('ubox', 6, .5, { near: 2, far: 5 }), P('deadtree', 4, 5, { near: 6, far: 18 }),
  ],
  villa: [
    P('tree1', 14, 2.5, { scale: [1.6, 2.1], near: 4, far: 22 }), P('tree2', 10, 2.5, { scale: [1.6, 2.1], near: 4, far: 22 }),
    P('tree3', 10, 2, { scale: [1.5, 1.9], near: 4, far: 18 }), P('bigtree', 3, 12, { scale: [.55, .7], near: 10, far: 30 }),
    P('bush', 12, 2.5, { scale: [1.1, 1.6], near: 2, far: 14 }), P('boulder', 8, 1.2, { scale: [1.6, 3.2], near: 3, far: 20, solid: true }),
  ],
  beach: [
    B('diner', 1, 10), B('store', 2, 10),
    P('tree1', 10, 2.5, { scale: [1.6, 2], near: 4, far: 18 }), P('tree2', 8, 2.5, { scale: [1.6, 2], near: 4, far: 18 }),
    P('bush', 10, 2.5, { scale: [1.1, 1.5], near: 2, far: 12 }), P('boulder', 6, 1.2, { scale: [1.6, 3], near: 3, far: 16, solid: true }),
  ],
  desert: [
    B('diner', 2, 10), B('motel', 2, 17), B('gas', 2, 16), B('garage', 2, 14),
    P('quiver', 14, .8, { scale: [1.8, 2.6], near: 4, far: 40 }), P('bush', 14, 2.5, { scale: [1, 1.5], near: 3, far: 40 }),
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
