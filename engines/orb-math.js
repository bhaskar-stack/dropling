/* What the Orb's bodies share: places on a ball, turned and seen from a little above. x is right, y up, z toward you. */

export const TURN = 2 * Math.PI;

/** Where on the ball a pointer is touching. Off the ball, it's the nearest place on its rim: a pull that kept growing as the pointer left would throw the goo out of the frame. */
export const touched = (x, y) => { const r = Math.max(1, Math.hypot(x, y)); return [x / r, y / r, Math.sqrt(Math.max(0, 1 - (x * x + y * y) / (r * r)))]; };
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

/* An error is a done that won't close. Every orb gets as far as finishing, but for
   one place that won't take. This is how far open that place is, by the seconds since
   it went wrong: 0 would be shut, and it never gets there. It gives, hauls itself nearly
   shut, strains there trembling, and slips back with a bounce; then again. */
const TRY = 3.3;
export function slip(since) {
  const soft = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
  const bounce = (v) => 1 + 0.2 * Math.exp(-v * 6) * Math.sin(v * 16);
  if (since < 0.25) return soft(0, 0.25, since);
  const v = (since - 0.25) % TRY;
  if (v < 1) return bounce(v + (since < 1.25 ? 0 : TRY - 2.87));
  if (v < 2.2) return mix(1, 0.42, soft(1, 2.2, v));
  if (v < 2.75) return 0.42 + 0.035 * Math.sin((v - 2.2) * 70);
  return v < 2.87 ? mix(0.42, 1, soft(2.75, 2.87, v)) : bounce(v - 2.87);
}
/** And the moment it goes wrong it shakes its head: how far aside, as a part of its width. */
export const shake = (since) => (since < 0.6 ? Math.sin(since * 26) * (1 - since / 0.6) * 0.045 : 0);
