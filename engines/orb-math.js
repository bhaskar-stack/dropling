/* What the Orb's bodies share: places on a ball, turned and seen from a little above. x is right, y up, z toward you. */

export const TURN = 2 * Math.PI;
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** The same made-up number, 0 to 1, for the same i every time. */
export const chance = (i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };

/** The i-th of n places spread evenly over a ball. */
export const spread = (i, n) => {
  const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996;
  return [Math.cos(a) * r, y, Math.sin(a) * r];
};
export const spun = ([x, y, z], a) => [x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a)];
export const tilted = ([x, y, z], a) => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
export const seen = (p, turn = 0, tilt = 0.42) => tilted(spun(p, turn), tilt);

/** How much bigger something looks for being nearer. */
export const near = (z) => 1 / (1 - z * 0.2);

/** How far to go toward a target this frame: the same journey however long the frame is, and all of it at once for a very long one. */
export const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
