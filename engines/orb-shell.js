/*
  Shell: a ball in pieces, held on by goo from the middle. It comes apart to
  work, and shuts when it's sure.

  The pieces are the ball cut halfway between evenly spread points, so shut,
  they meet edge to edge with nothing missing. Each has a face and paler sides;
  behind them a drop sits in the middle with a neck to every piece, thinning as
  a piece is pulled away.
*/

import { TURN, chance, clamp, ease, mix, near, seen, spread } from "./orb-math.js";

export const layers = { back: 1, goo: ["back"] };

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };

/** The ball cut into n pieces: each its middle, and its outline on the ball, anticlockwise from outside. */
export function pieces(n) {
  const middles = Array.from({ length: n }, (_, i) => spread(i, n));
  return middles.map((c) => {
    const a = unit([-c[2], 0, c[0]]), b = [c[1] * a[2] - c[2] * a[1], c[2] * a[0] - c[0] * a[2], c[0] * a[1] - c[1] * a[0]];
    let shape = [[-3, -3], [3, -3], [3, 3], [-3, 3]];           // a flat sheet on the ball at this point, trimmed by every neighbour
    for (const other of middles) {
      if (other === c) continue;
      const d = other.map((v, j) => v - c[j]), over = ([x, y]) => dot(d, a) * x + dot(d, b) * y + dot(d, c), kept = [];
      shape.forEach((p, i) => {
        const q = shape[(i + 1) % shape.length], at = over(p), to = over(q);
        if (at <= 0) kept.push(p);
        if (at * to < 0) kept.push([mix(p[0], q[0], at / (at - to)), mix(p[1], q[1], at / (at - to))]);
      });
      shape = kept;
    }
    /* back onto the ball, with points along each edge so it curves */
    const outline = shape.flatMap((p, i) => {
      const q = shape[(i + 1) % shape.length];
      return [0, 0.2, 0.4, 0.6, 0.8].map((k) => unit(c.map((v, j) => v + a[j] * mix(p[0], q[0], k) + b[j] * mix(p[1], q[1], k))));
    });
    return { c, outline };
  });
}

export function make(size) {
  const n = size > 150 ? 18 : size > 50 ? 14 : 10;
  const all = pieces(n).map((p) => ({ ...p, open: 0, fall: 0, turn: 0, at: p.c }));
  let twist = 0;

  /* how far out a piece is, from the middle */
  const opened = (p, i, k) => {
    const h = chance(i);
    if (k.state === "listening") return 0.05 + Math.max(0, p.at[0] * k.voice[0] + p.at[1] * k.voice[1] + 0.15) * (0.1 + 0.4 * k.lv);   // open on the voice's side
    if (k.state === "searching") { const f = ((k.t * 0.3) % 1) * n, d = Math.min(Math.abs(i - f), n - Math.abs(i - f)); return 0.03 + 0.52 * Math.exp(-d * d * 1.6); }   // out in turn, as if checking under each
    if (k.state === "speaking") return 0.06 + k.lv * (0.08 + 0.42 * h);   // blown apart, some further than others
    return { thinking: 0.03, done: 0.022, error: 0 }[k.state];
  };

  return {
    step(dt, k) {
      /* thinking, the two halves turn against each other; after, they go on round to where they fit */
      twist = k.still ? 0.5 * k.w.thinking : twist + dt * 1.5 * k.w.thinking;
      if (!k.still) twist += (Math.round(twist / TURN) * TURN - twist) * ease(dt, 3 * (1 - k.w.thinking));
      all.forEach((p, i) => {
        p.turn = k.turn + (p.c[1] > 0 ? twist : -twist);
        p.at = seen(p.c, p.turn);
        const out = opened(p, i, k) + 0.25 * k.press * Math.max(0, dot(p.at, k.finger)) ** 8;   // a piece lifts to a pointer over it
        p.open += (out - p.open) * ease(dt, k.state === "speaking" || k.state === "listening" ? 16 : 7);
        p.fall += ((k.state === "error" ? 1 : 0) - p.fall) * ease(dt, k.state === "error" ? 3 + 4 * chance(i) : 6);
      });
    },
    draw(front, back, s, k) {
      const R = 0.7, lift = 0.27 * k.w.thinking * (1 + 0.15 * Math.sin(k.t * 2.6));
      const drawn = all.map((p, i) => {
        const u = (i + 0.5) / n - 0.5, lie = [u * 1.7, -0.78 + (i % 3) * 0.27 * (1 - Math.abs(u) * 1.7), 0.3 * chance(i)], roll = p.fall * (chance(i) - 0.5) * 4;
        const out = p.at.map((v, j) => v * p.open + (j === 1 ? Math.sign(p.c[1]) * lift : 0)), mid = p.at.map((v, j) => v * R * 0.8 + out[j]);
        const put = (q, deep) => {
          let v = seen(q, p.turn).map((x, j) => x * R * deep + out[j]);
          if (p.fall > 0.002) {                                 // rolling, and shrinking a little, down into the heap
            const [x, y, z] = v.map((x, j) => (x - mid[j]) * mix(1, 0.6, p.fall));
            v = [x * Math.cos(roll) - y * Math.sin(roll), x * Math.sin(roll) + y * Math.cos(roll), z].map((x, j) => x + mix(mid[j], lie[j], p.fall));
          }
          const big = near(v[2]) * s;
          return [v[0] * big, -v[1] * big];
        };
        return { p, z: p.at[2] * (R + p.open), outer: p.outline.map((q) => put(q, 1)), inner: p.outline.map((q) => put(q, 0.8)), root: put(p.c, 0.7) };
      }).sort((a, b) => a.z - b.z);

      const held = clamp(1 - k.w.error * 1.6);
      back.fillStyle = back.strokeStyle = k.side;
      back.lineCap = "round";
      if (held > 0) {
        back.beginPath(); back.arc(0, 0, 0.3 * held * s, 0, 7); back.fill();
        for (const d of drawn) { back.lineWidth = Math.max(0.5, s * (0.2 - 0.16 * Math.min(1, d.p.open)) * held); back.beginPath(); back.moveTo(0, 0); back.lineTo(d.root[0], d.root[1]); back.stroke(); }
      }

      const path = (points) => { front.beginPath(); points.forEach(([x, y], i) => (i ? front.lineTo(x, y) : front.moveTo(x, y))); front.closePath(); };
      front.lineJoin = "round";
      front.lineWidth = s * 0.02;
      for (const d of drawn) {
        if (d.z < -0.25 && d.p.open < 0.09 && d.p.fall < 0.05) continue;   // round the back of a shut ball
        front.fillStyle = front.strokeStyle = k.side;
        d.outer.forEach((q, i) => { const j = (i + 1) % d.outer.length; path([q, d.outer[j], d.inner[j], d.inner[i]]); front.fill(); front.stroke(); });
        const facing = d.outer.reduce((sum, [x, y], i) => { const [u, v] = d.outer[(i + 1) % d.outer.length]; return sum + x * v - u * y; }, 0) < 0;
        if (facing) front.fillStyle = k.ink;
        path(facing ? d.outer : d.inner);
        front.fill();
      }
      return "goo";
    },
  };
}
