/*
  Shell: a ball in pieces, held on by goo from the middle. It comes apart to
  work, and shuts when it's sure. When it fails, the bottom half drops and hangs
  from the top by its goo; it hauls itself up, nearly shuts, and drops again.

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
  const all = pieces(n).map((p) => ({ ...p, open: 0, turn: 0, at: p.c }));
  let twist = 0;

  /* how far out a piece is, from the middle */
  const opened = (p, i, k) => {
    const h = chance(i);
    if (k.state === "listening") return 0.05 + Math.max(0, p.at[0] * k.voice[0] + p.at[1] * k.voice[1] + 0.15) * (0.1 + 0.4 * k.lv);   // open on the voice's side
    if (k.state === "searching") { const f = ((k.t * 0.3) % 1) * n, d = Math.min(Math.abs(i - f), n - Math.abs(i - f)); return 0.03 + 0.52 * Math.exp(-d * d * 1.6); }   // out in turn, as if checking under each
    if (k.state === "speaking") return 0.06 + k.lv * (0.08 + 0.42 * h);   // blown apart, some further than others
    if (k.state === "error") return 0.022 + (p.c[1] > 0 ? 0 : 0.07 * k.open);   // the half that dropped is shaken a little loose
    return { thinking: 0.03, done: 0.022 }[k.state];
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
      });
    },
    draw(front, back, s, k) {
      const R = 0.7, lift = 0.27 * k.w.thinking * (1 + 0.15 * Math.sin(k.t * 2.6));
      /* dropped: the top half goes up a little, relieved of it, and the bottom swings from it */
      const drop = k.open * k.w.error, up = 0.1 * drop, down = -0.46 * drop, sway = drop * (0.1 + 0.07 * Math.sin(k.t * 2.1));
      const hang = ([x, y, z], top) => { const a = top ? -sway * 0.3 : sway; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a) + (top ? up : down), z]; };
      const drawn = all.map((p) => {
        const top = p.c[1] > 0, out = p.at.map((v, j) => v * p.open + (j === 1 ? Math.sign(p.c[1]) * lift : 0));
        const put = (q, deep) => {
          const v = hang(seen(q, p.turn).map((x, j) => x * R * deep + out[j]), top);
          const big = near(v[2]) * s;
          return [v[0] * big, -v[1] * big];
        };
        return { p, z: p.at[2] * (R + p.open), outer: p.outline.map((q) => put(q, 1)), inner: p.outline.map((q) => put(q, 0.8)), root: put(p.c, 0.7) };
      }).sort((a, b) => a.z - b.z);

      back.fillStyle = back.strokeStyle = k.side;
      back.lineCap = "round";
      /* the drop in the middle parts in two, one kept in each half */
      const heart = [hang([0, 0.2 * drop, 0], true), hang([0, -0.2 * drop, 0], false)], big = 0.3 - 0.06 * drop;
      back.beginPath();
      for (const [x, y] of heart) { back.moveTo((x + big) * s, -y * s); back.arc(x * s, -y * s, big * s, 0, 7); }
      back.fill();
      for (const d of drawn) {
        const [x, y] = heart[d.p.c[1] > 0 ? 0 : 1];
        back.lineWidth = Math.max(0.5, s * (0.2 - 0.16 * Math.min(1, d.p.open))); back.beginPath(); back.moveTo(x * s, -y * s); back.lineTo(d.root[0], d.root[1]); back.stroke();
      }
      /* what it hangs by: three necks, thinner the further it's dropped, seen in front of the far pieces and behind the near ones */
      const necks = () => {
        front.fillStyle = k.side;
        /* a pool of it in the bottom half, that they come up out of */
        const [px, py] = hang([0, -0.34, 0], false);
        front.beginPath(); front.ellipse(px * s, -py * s, 0.56 * s, 0.17 * s, -sway, 0, 7); front.fill();
        for (const [x, wide] of [[-0.4, 0.12], [-0.02, 0.17], [0.38, 0.13]]) {
          const a = hang([x, 0.3, 0], true), b = hang([x, -0.3, 0], false), thin = wide * mix(0.9, 0.16, clamp(drop)), side = (p, r) => [(p[0] + r) * s, -p[1] * s];
          const curve = (from, to, r) => { const y = (from[1] + to[1]) / 2, x0 = ((a[0] + b[0]) / 2 + r) * s; front.bezierCurveTo(x0, mix(from[1], y, 0.75), x0, mix(to[1], y, 0.75), ...to); };
          front.beginPath();
          front.moveTo(...side(a, -wide)); curve(side(a, -wide), side(b, -wide), -thin);
          front.lineTo(...side(b, wide)); curve(side(b, wide), side(a, wide), thin);
          front.fill();
        }
      };

      const path = (points) => { front.beginPath(); points.forEach(([x, y], i) => (i ? front.lineTo(x, y) : front.moveTo(x, y))); front.closePath(); };
      front.lineJoin = "round";
      front.lineWidth = s * 0.02;
      /* hanging open, you see into it: the far pieces' insides are darker, so the goo stands out from them */
      const inside = drop > 0.01 ? `rgb(${k.rgb.side.map((v, i) => Math.round(255 * mix(v, k.rgb.page[i], 0.6 * clamp(drop)))).join(" ")})` : k.side;
      let hung = drop <= 0.01;
      for (const d of drawn) {
        if (!hung && d.z > 0) { necks(); hung = true; }
        if (d.z < -0.25 && d.p.open < 0.09 && drop < 0.05) continue;   // round the back of a shut ball
        front.fillStyle = front.strokeStyle = d.z > 0 ? k.side : inside;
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
