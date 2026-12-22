/*
  Bead and Lava, drawn as drops on a 2D canvas for when there's no graphics card.
  It's Bead without the necks, and since a state is only a matter of how much goo
  is where, all six still read.

  tone() here is the same sum as in orb-surface.js; change one, change both.
*/

import { clamp, mix } from "./orb-math.js";

const smooth = (lo, hi, v) => { const t = clamp((v - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t); };

/* failed: all there but a patch (Bead), or all but the bottom, with a glob hanging off it (Lava) */
const apart = (a, b) => Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1));
const patched = (n, k) => { const w = 0.4 * (1 - smooth(5, 9, k.M)); return 1.15 - 1.06 * Math.min(1, 0.42 + 0.6 * k.open) * (1 - smooth(0.4 + w, 1.05 + w, apart(n, [0.499, 0.419, 0.758]))); };
const hanging = (n, k) => { const low = 0.36 + 0.36 * k.open; return 1.15 * Math.max(smooth(-0.06, 0.18, n[1]), 1 - smooth(0.26, 0.36, apart(n, [0, -Math.sin(low), Math.cos(low)]))); };

/** How much goo there is at a place on the ball (x right, y up, z toward you), 0 to a little over 1. */
export function tone([x, y, z], k) {
  const lam = (x * k.L[0] + y * k.L[1] + z * k.L[2]) * 0.5 + 0.5;
  let t = 0.92 * smooth(0.1, 1.05, k.lit > 0 ? lam : 1 - lam);
  const d = Math.acos(clamp(x * k.from[0] + y * k.from[1] + z * k.from[2], -1, 1)) / (Math.PI / 2);
  t += k.wave * Math.sin(d * 8.5 - k.phase) * (0.14 + 0.42 * k.lv);
  t = mix(t, t * 0.8 + 0.08, k.wave);
  const turn = 2 * Math.PI, a = ((((Math.atan2(x, z) - k.front + Math.PI) % turn) + turn) % turn) - Math.PI;
  t = mix(t, 0.14 + 1.05 * Math.exp(-a * a * (a < 0 ? 2.2 : 26)), k.sweep);
  t = mix(t, t * 0.35 + 0.8, k.flood);
  if (k.fail > 0) t = mix(t, k.hangs ? hanging([x, y, z], k) : patched([x, y, z], k), k.fail);
  t += k.poke * Math.exp(-((x - k.pt[0]) ** 2 + (y - k.pt[1]) ** 2) * 7);
  return clamp((t + k.base) * k.born, 0, 1.15);
}

/** Every drop on the near side: where it is on the ball, and how big. */
export function drops(k) {
  const out = [], step = Math.PI / k.M, tilt = [Math.cos(0.42), Math.sin(0.42)];
  for (let r = 0; r < k.M; r++) {
    const la = (r + 0.5 - 0.5 * k.M) * step, n = Math.max(3, Math.round(2 * k.M * Math.cos(la)));
    for (let i = 0; i < n; i++) {
      const lo = ((i + (r % 2) / 2) * 2 * Math.PI) / n + k.turn;
      const x = Math.sin(lo) * Math.cos(la), up = Math.sin(la), near = Math.cos(lo) * Math.cos(la);
      const y = up * tilt[0] - near * tilt[1], z = up * tilt[1] + near * tilt[0];
      if (z > 0.02) out.push({ x, y, z, size: step * (0.09 + (0.5 + 0.35 * Math.max(k.flood, k.fail)) * tone([x, y, z], k)) });
    }
  }
  return out;
}

/** @param {CanvasRenderingContext2D} to @param {number} px */
export function drawDrops(to, px, k) {
  const R = px / 2.48;
  to.save();
  to.setTransform(1, 0, 0, 1, 0, 0);
  to.clearRect(0, 0, px, px);
  to.translate(px / 2, px / 2);
  to.beginPath();
  to.arc(0, 0, R, 0, 7);
  to.fillStyle = "rgb(255 255 255 / .09)";
  to.fill();
  to.clip();
  to.fillStyle = "#fff";
  to.beginPath();
  for (const d of drops(k)) {
    /* a drop near the edge is seen from the side, so it's flat in the direction it faces away */
    const a = Math.atan2(-d.y, d.x);
    to.moveTo(d.x * R + Math.cos(a) * d.size * d.z * R, -d.y * R + Math.sin(a) * d.size * d.z * R);
    to.ellipse(d.x * R, -d.y * R, d.size * d.z * R, d.size * R, a, 0, 2 * Math.PI);
  }
  to.fill();
  to.restore();
}
