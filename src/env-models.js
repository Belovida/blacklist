import { billboardPosters } from './ads.js';
// Ready-made 3D environment models (Tencent HY 3D + Poly Haven CC0) placed beside the track.
// Placement is planned synchronously while the world is built (so collisions are registered in time);
// the GLB models are streamed in afterwards and cloned into the planned spots.

const B = (name, count, radius, extra = {}) => ({ name, count, radius, solid: true, face: true, near: 6, far: 34, scale: [1, 1], ...extra });
const P = (name, count, radius, extra = {}) => ({ name, count, radius, solid: false, face: false, near: 2, far: 10, scale: [1, 1], ...extra });

// radius = footprint half-diagonal at scale 1 (metres)
const SETS = {
  city: [
    B('office', 3, 10, { far: 40 }), B('apartments', 4, 7), B('store', 3, 10), B('gas2', 1, 15), B('club', 2, 10), B('hotel', 2, 11), P('foodtruck', 1, 3.6, { face: true, solid: true, near: 2, far: 5 }),
    B('billboard', 2, 12, { near: 8, far: 30 }), P('busstop', 4, 2.8, { face: true, solid: true, near: 2, far: 4 }),
    P('statue', 2, 2, { face: true, solid: true, near: 3, far: 7 }),
    P('palm', 8, 2.5, { scale: [1.6, 2.3], near: 2, far: 6 }),
    P('tree1', 6, 2.5, { scale: [1.5, 1.9], near: 3, far: 8 }), P('tree3', 6, 2, { scale: [1.5, 1.8], near: 3, far: 8 }),
    P('bench', 6, 1, { face: true, near: 1.5, far: 3 }), P('planter', 6, .8, { face: true, near: 1.5, far: 3 }),
    P('hydrant', 8, .6, { near: 1.5, far: 3 }), P('ubox', 6, .5, { near: 2, far: 4 }), P('pbox', 3, .6, { near: 2, far: 4 }), P('trash', 6, 1, { near: 2, far: 5 }),
  ],
  port: [
    B('warehouse', 4, 14, { far: 42 }), B('apartments', 2, 7), B('garage', 2, 14), B('billboard', 1, 12, { near: 8, far: 30 }), B('containers', 4, 9.2, { near: 6, far: 34 }), B('watertower', 1, 4.3, { near: 8, far: 30 }),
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
    B('diner', 1, 10), B('store', 2, 10), P('foodtruck', 2, 3.6, { face: true, solid: true, near: 2, far: 6 }),
    P('palm', 14, 2.5, { scale: [1.7, 2.5], near: 2, far: 18 }),
    P('tree1', 6, 2.5, { scale: [1.6, 2], near: 4, far: 18 }), P('tree2', 6, 2.5, { scale: [1.6, 2], near: 4, far: 18 }),
    P('shrub', 6, 3, { scale: [1, 1.4], near: 2, far: 12 }), P('bush', 8, 2.5, { scale: [1.1, 1.5], near: 2, far: 12 }),
    P('bench', 6, 1, { face: true, near: 1.5, far: 4 }), P('picnic', 4, 1.9, { near: 3, far: 10 }), P('tableset', 3, 1, { near: 3, far: 8 }),
    P('statue', 1, 2, { face: true, solid: true, near: 4, far: 8 }),
    P('boulder', 6, 1.2, { scale: [1.6, 3], near: 3, far: 16, solid: true }),
  ],
  desert: [
    B('diner', 2, 10), B('motel', 2, 17), B('billboard', 3, 12, { near: 8, far: 40 }), B('watertower', 2, 4.3, { near: 10, far: 40 }), B('gas', 1, 16), B('gas2', 1, 15), B('garage', 2, 14),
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

// Small props stop drawing far earlier than buildings: at speed nobody sees a hydrant 200 m away.
const SOLID_BIG = new Set(['office', 'apartments', 'store', 'gas', 'gas2', 'club', 'hotel', 'billboard', 'warehouse', 'garage', 'containers', 'watertower', 'diner', 'motel', 'bigtree']);
const placed = [];
let envTick = 0;
export function cullEnvModels(x, z, lite, force) {
  if (!force && ++envTick % 12) return;
  for (const p of placed) {
    const reach = p.reach * (lite ? .6 : 1);
    p.o.visible = (p.o.position.x - x) ** 2 + (p.o.position.z - z) ** 2 < reach * reach;
  }
}

let boards = 0;
export function spawnEnvModels(plan, load, scene, shadows) {
  const names = [...new Set(plan.map((p) => p.name))];
  for (const name of names) {
    load('env-' + name).then((model) => {
      for (const p of plan) {
        if (p.name !== name) continue;
        const o = model.clone(true);
        o.position.set(p.x, 0, p.z); o.rotation.y = p.rot; o.scale.setScalar(p.scale);
        o.traverse((c) => { if (c.isMesh) { c.castShadow = shadows; c.receiveShadow = shadows; c.frustumCulled = true; } });
        if (name === 'billboard') o.add(billboardPosters(boards++)); // the model comes with blank panels
        scene.add(o); o.updateMatrixWorld(true); // after joining the scene: hill districts tilt the whole world
        o.traverse((c) => { c.matrixAutoUpdate = false; }); placed.push({ o, reach: p.street ? 230 : SOLID_BIG.has(name) ? 460 : 150 });
      }
    }).catch((e) => console.warn('env model failed', name, e));
  }
}

