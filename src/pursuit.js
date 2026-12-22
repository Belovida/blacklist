// Pursuit rules, kept free of three.js so the tests can run them. Every distance is in metres.
export const ROLES = ['tail', 'left', 'right', 'front'];
/** Where a unit wants to be: metres behind the player (negative = ahead) and metres to the side. */
export function station(role, heat, playerSpeed, lunge) {
  if (playerSpeed < 9) return { tail: [5.4, 0], left: [.2, 2.9], right: [.2, -2.9], front: [-5.6, 0] }[role]; // box in a stopped car
  if (lunge) return { tail: [2.6, .9], left: [.8, .9], right: [.8, -.9], front: [-4.8, 0] }[role];
  const shy = heat < 2 ? 5 : 1.6; // a first patrol follows, it does not wrestle
  return { tail: [13.5, 0], left: [shy, 3.6], right: [shy, -3.6], front: [playerSpeed < 26 ? -5.6 : -12, 0] }[role]; // the tail stays behind the chase camera, the one ahead closes the lane on a slow car
}
/** Fastest a unit can take the road ahead. `bends` is [[metres ahead, curvature 1/m], …]. Its grip grows with the heat, so bends are where a good driver gets away. */
export function cornerSpeed(bends, heat, heavy, edge = 0) {
  const grip = 7 + heat * 2.6 + (heavy ? 1.5 : 0) + edge * 4; let v = 99;
  for (const [dist, curve] of bends) if (curve > 1e-4) v = Math.min(v, Math.sqrt(grip / curve + 2 * 13 * Math.max(0, dist - 6)));
  return v;
}
export const topSpeed = (heat, heavy, behind = 0, edge = 0) => 47 + heat * 3.2 + edge * 8 + (heavy ? 2.5 : 0) + Math.max(0, Math.min(1.5 * heat, (behind - 45) * .08));
/** Speed a unit aims for. `behind` is how far it trails the player. */
export function chaseSpeed({ behind, want, playerSpeed, heat, corner, heavy, edge = 0 }) {
  if (playerSpeed < 9) return Math.max(-7, Math.min(16, (behind - want) * 1.3));
  return Math.max(6, Math.min(topSpeed(heat, heavy, behind, edge), corner, playerSpeed + Math.max(-15, Math.min(17, (behind - want) * .6))));
}
/** m/s² a unit can find at this speed. */
export const pull = (speed, heat, edge = 0) => Math.max(2.5, (10 + heat * 1.8 + edge * 5) * (1 - speed / (56 + heat * 5 + edge * 10)));
/** 0–1: how far the player's car has grown from the first one. The force sends faster drivers after a faster car. */
export const carEdge = (up, torque) => Math.max(0, Math.min(1, (up.engine || 0) * .12 + (up.tires || 0) * .07 + (up.nitro || 0) * .05 + (torque - .96) * .8));
export const heatStep = (heat) => 19 + heat * 3;
export const unitsWanted = (heat, free) => Math.min(4, [0, 1, 2, 3, 3, 4][heat] + (free ? 1 : 0));
export const escapeTime = (heat) => 3.6 + heat * .7;
/** Metres at which they lose you: one patrol sees less far than a whole net. */
export const sight = (heat) => 80 + heat * 11;
export const BUST_TIME = 3;
/** Damage from a hit: closing speed counts, a wall behind the unit counts more. */
export const hitDamage = (closing, pinned, heavy) => (Math.max(0, closing - 1.5) * 5.5 + (pinned ? 26 : 0)) / (heavy ? 1.7 : 1);
/** Double red, double blue, about three flashes a second. */
export function beacon(clock, phase) { const s = Math.floor(((clock * 1.25 + phase) % 1) * 12); return [s === 0 || s === 1 || s === 3 || s === 4, s === 6 || s === 7 || s === 9 || s === 10]; }
/** Speed after running into another car: `other` is its speed along your own direction. */
export const afterCrash = (speed, other, mass) => other + (speed - other) * Math.min(.5, .30 * Math.sqrt(mass / 1350));
/** Seconds of chase before the crews change. */
export const shift = (heat) => 42 + heat * 9;
