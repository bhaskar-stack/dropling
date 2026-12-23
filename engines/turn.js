/*
  Turn: how a character turns its back, or looks to one side.

  It turns the way goo would. The top goes first, the middle follows and the
  bottom comes last, so on the way round the body is wound up like a wrung
  cloth: pinched at the waist, a little taller, its top leaning ahead of its
  feet. Then the slack catches up and it wobbles straight again.

  It's still only flat circles. Each part of the body is given a depth, how
  far it stands in front of the middle or behind it, and is swung round an
  upright line through the main lobe by the angle at its own height. A lump on
  the left goes out of sight and comes round on the right, so the back is a
  different silhouette and not the front with its face rubbed off. The eyes
  ride on the front: they narrow as they near the edge and slip behind it.

  The back has a mark of its own, a little tail that curls up. From the side
  it's part of the goo and changes the outline; from behind it lies over the
  body, a shade off it. It wags now and then.

  Everything here is worked out from angles, with no page and no time in it,
  so the server can draw a character already turned.
*/

/** @typedef {import("./character.js").Circle} Circle */
/** @typedef {import("./character.js").BlobShape} BlobShape */
/** @typedef {"front" | "left" | "right" | "away"} Facing */
/** @typedef {{ top: number, mid: number, low: number }} Angles  degrees, for the head, the middle and the bottom */

/** The way it faces, in degrees: a positive angle carries the face to the right. */
export const FACING = Object.freeze({ front: 0, right: 30, left: -30, away: 180 });
/** The head is quick, the middle follows and the bottom trails and overshoots: that spread is the twist. */
export const TURN = Object.freeze({
  top: { stiffness: 150, damping: 19 },
  mid: { stiffness: 60, damping: 10 },
  low: { stiffness: 26, damping: 6.4 },
});

const D = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ramp = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* the tail from root to tip: across, up from the main lobe's middle and out behind, in main lobe radii */
const TAIL = [[0, 0.5, 0], [0.05, 0.38, 0.2], [0.17, 0.23, 0.3], [0.3, 0.18, 0.24]];
const TAIL_FAT = [0.17, 0.155, 0.14, 0.12];

/**
 * Where to turn to from an angle: the short way round, and when it's exactly
 * half a turn, on in the direction it last went, so turning away and back
 * again goes all the way round rather than unwinding.
 * @param {number} from
 * @param {Facing} facing
 * @param {number} way  1 or -1, the last direction
 */
export function turnTo(from, facing, way = 1) {
  const by = ((((FACING[facing] - from) % 360) + 540) % 360) - 180;
  return from + (Math.abs(by) === 180 ? 180 * way : by);
}

/**
 * The body as it's turned: takes parts and face from where they'd be facing
 * front to where they are now. Facing front and unwound it changes nothing.
 * @param {Circle} main  the main lobe, which it turns about
 * @param {Angles} angles
 */
export function twist(main, { top, mid, low }) {
  const R = main.r, k = R / 28, wind = top - low;
  /* how high up the body, 0 at the floor to 1 at the head */
  const up = (y) => clamp((main.y + R - y) / (2 * R + 14 * k), 0, 1);
  const at = (y) => { const u = up(y); return D * (u > 0.5 ? mix(mid, top, u * 2 - 1) : mix(low, mid, u * 2)); };
  /* wound up, the head leans ahead of the feet */
  const shear = Math.sin(clamp(wind, -160, 160) * D * 0.8) * 26 * k;
  const ahead = (y) => shear * (up(y) - 0.4);

  /** @param {Circle} c @param {number} z  how far in front of the middle it stands */
  const part = (c, z = 0) => {
    const a = at(c.y), dx = c.x - main.x;
    const deep = z * Math.cos(a) - dx * Math.sin(a);
    const pinch = 1 - Math.min(0.17, Math.abs(wind) * 0.0016) * (1 - Math.abs(up(c.y) - 0.55) * 1.6);
    return {
      x: main.x + dx * Math.cos(a) + z * Math.sin(a) + ahead(c.y),
      y: c.y,
      r: c.r * pinch * (1 + (deep - z) / 260),       // a touch bigger nearer you
    };
  };

  /**
   * Something on the face: where it is now, and how wide it still looks, from
   * 1 straight on to 0 at the edge and round the back.
   * @param {number} x
   * @param {number} y
   * @param {number} middle  the middle of the face
   */
  const onFace = (x, y, middle) => {
    const a = mix(mid, top, 0.75) * D, ball = Math.max(R * 0.98, Math.abs(x - middle) * 1.6);
    const from = Math.asin((x - middle) / ball), now = from + a;
    return {
      x: main.x + (middle - main.x) * Math.cos(a) + Math.sin(now) * ball + ahead(y),
      k: clamp(Math.cos(now) / Math.cos(from), 0, 1),
    };
  };

  /**
   * The tail: in profile it's goo, from behind a stroke over the body.
   * @param {number} [wag]  -1 to 1
   * @returns {{ circles: Circle[], d: string, w: number, show: number }}
   */
  const tail = (wag = 0) => {
    const a = at(main.y + R * 0.35);
    const pts = TAIL.map(([x, y, out], i) => part(
      { x: main.x + (x + wag * i * 0.09) * R, y: main.y + y * R, r: R * TAIL_FAT[i] },
      -(Math.sqrt(1 - y * y) + out) * R,
    ));
    const f = (v) => v.toFixed(2), [p, q, s, e] = pts;
    return {
      circles: Math.abs(Math.sin(a)) > 0.3 ? pts : [],     // otherwise it's all behind the body, or drawn over it
      d: `M${f(p.x)} ${f(p.y)}C${f(q.x)} ${f(q.y)} ${f(s.x)} ${f(s.y + R * 0.1)} ${f(e.x)} ${f(e.y)}`,
      w: R * 0.2,
      show: ramp(0.3, 0.75, -Math.cos(a)),
    };
  };

  return {
    part, onFace, tail,
    /** Wound up it stands a little taller. */
    stretch: 1 + Math.min(0.13, Math.abs(wind) * 0.0012),
    /** Where something on the floor under the body goes. @param {number} x */
    floor: (x) => main.x + (x - main.x) * Math.cos(mid * D),
  };
}

/**
 * Keep something on the face inside the body's outline at its height, so an
 * eye going round the side presses up against the edge and never pokes out.
 * @param {number} x
 * @param {number} y
 * @param {number} half  half its width
 * @param {Circle[]} lobes
 */
export function within(x, y, half, lobes) {
  let left = Infinity, right = -Infinity;
  for (const c of lobes) {
    const h = c.r * c.r - (y - c.y) ** 2;
    if (h <= 0) continue;
    left = Math.min(left, c.x - Math.sqrt(h));
    right = Math.max(right, c.x + Math.sqrt(h));
  }
  const a = left + half + 0.6, b = right - half - 0.6;
  return a < b ? clamp(x, a, b) : x;
}

/** Narrow something about its own middle, as an attribute; nothing when it's full width. @param {number} x @param {number} k */
export const narrow = (x, k) => (k > 0.999 ? undefined : `translate(${(x * (1 - k)).toFixed(2)} 0) scale(${k.toFixed(3)} 1)`);
/** Narrower than this and it's gone round the back. */
export const GONE = 0.03;

/**
 * A shape already turned and at rest, for the server to draw and for anything
 * that has to know the outline it settles into.
 * @param {BlobShape} shape
 * @param {Facing} [facing]
 * @returns {Omit<BlobShape, "eyes"> & { eyes: (Circle & { k: number })[], mouth: { x: number, k: number }, tail: ReturnType<ReturnType<typeof twist>["tail"]> | null }}
 */
export function turnShape(shape, facing = "front") {
  const middle = (shape.eyes[0].x + shape.eyes[1].x) / 2;
  if (facing === "front") return { ...shape, eyes: shape.eyes.map((e) => ({ ...e, k: 1 })), mouth: { x: middle, k: 1 }, tail: null };
  const a = FACING[facing], t = twist(shape.parts.lobe0, { top: a, mid: a, low: a });
  const parts = Object.fromEntries(Object.entries(shape.parts).map(([n, c]) => [n, t.part(c, shape.depth[n])]));
  const lobes = Object.entries(parts).filter(([n, c]) => n.startsWith("lobe") && c.r > 0).map(([, c]) => c);
  return {
    ...shape, parts,
    eyes: shape.eyes.map((e) => { const o = t.onFace(e.x, e.y, middle); return { ...e, k: o.k, x: within(o.x, e.y, e.r * o.k, lobes) }; }),
    mouth: t.onFace(middle, shape.eyes[0].y, middle),
    tail: facing === "away" ? t.tail() : null,
  };
}
