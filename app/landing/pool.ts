/* Still water, for the dots to float on. Stir it and rings spread out from there, slower than a hand moves, passing through
   one another and dying away. It's the real thing worked out on a grid, each place pulled towards its neighbours, so nothing
   here says what a ring looks like: that comes by itself. */

const PACE = 13;          // places a second a ring travels
const LOSS = .85;         // how fast the water settles
const STEP = 1 / 60;      // s, the longest it's worked out in one go
const WIDE = 3.1;         // places, how wide a touch is
const BOB = 6.8, BOBS = 1.25;   // a drop goes down and up a few times where it fell, each making a ring

export function pool(cols: number, rows: number) {
  const n = cols * rows, high = new Float32Array(n), speed = new Float32Array(n);
  let drops: { x: number; y: number; force: number; age: number }[] = [], left = 0, quiet = 0, awake = false;

  /** Press the water at a place. What goes down in the middle comes up round it, so it's moved about and never added to. */
  function press(x: number, y: number, force: number) {
    const reach = Math.ceil(WIDE * 2.4);
    for (let j = Math.max(1, Math.floor(y) - reach); j <= Math.min(rows - 2, Math.ceil(y) + reach); j++) for (let i = Math.max(1, Math.floor(x) - reach); i <= Math.min(cols - 2, Math.ceil(x) + reach); i++) {
      const d = ((i + .5 - x) ** 2 + (j + .5 - y) ** 2) / (WIDE * WIDE);
      speed[j * cols + i] += force * (1 - d) * Math.exp(-d);
    }
    awake = true;
  }

  function step(dt: number) {
    for (const d of drops) { press(d.x, d.y, d.force * Math.cos(d.age * BOB) * Math.exp(-d.age * BOBS) * dt); d.age += dt; }
    drops = drops.filter((d) => d.age < 2.6);
    const pull = PACE * PACE * dt, keep = Math.exp(-LOSS * dt);
    for (let y = 1; y < rows - 1; y++) for (let x = 1, i = y * cols + 1; x < cols - 1; x++, i++) {
      /* the corners count too, a little, or the rings come out as diamonds */
      const near = high[i - 1] + high[i + 1] + high[i - cols] + high[i + cols], far = high[i - cols - 1] + high[i - cols + 1] + high[i + cols - 1] + high[i + cols + 1];
      speed[i] = (speed[i] + (near * 4 + far - high[i] * 20) / 6 * pull) * keep;
    }
    let most = 0;
    for (let y = 1; y < rows - 1; y++) for (let x = 1, i = y * cols + 1; x < cols - 1; x++, i++) {
      /* it dies away towards the edges, so a ring runs out of the picture instead of bouncing back off its frame */
      const edge = Math.min(x, y, cols - 1 - x, rows - 1 - y);
      if (edge < 7) speed[i] *= 1 - (7 - edge) * .018;
      high[i] += speed[i] * dt;
      if (edge < 7) high[i] *= 1 - (7 - edge) * .012;
      const a = Math.abs(high[i]); if (a > most) most = a;
    }
    /* flat for a moment, not just this once: it's also flat as a ring begins, and as one turns over */
    quiet = most < .012 && !drops.length ? quiet + dt : 0;
    if (quiet > .4) { high.fill(0); speed.fill(0); quiet = 0; awake = false; }
  }

  return {
    /** How far each place is above or below still, about -1 to 1. */
    high,
    press,
    /** Let a drop fall in: a few rings, one after another. */
    drop(x: number, y: number, force: number) { drops.push({ x, y, force, age: 0 }); awake = true; },
    /** Let time pass. Does nothing while it's still. */
    run(dt: number) { if (!awake) return; left = Math.min(left + dt, STEP * 6); while (left >= STEP && awake) { step(STEP); left -= STEP; } },
    get awake() { return awake; },
  };
}
