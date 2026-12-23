/*
  Blob: a little character made of the kit's goo.

  A body of one to four lobes run through the goo filter, so they melt into one
  soft shape, and two drops for eyes. A seed always gives the same Blob: how
  many lobes and where, the eyes' size and spacing, a topper (nothing, an
  antenna drop on a thin neck, or a sprout of two buds) and a shade of the
  accent. A whole family comes from a list of names without drawing any.

  At rest it breathes (the lobes swell and rise a little, on its own slow
  beat), blinks now and then (each Blob on its own clock, so a row never blinks
  together) and watches the pointer: the eyes get there first and the body
  leans after them, with the antenna swinging a beat behind that. Its lobes
  sway after the body like jelly, the higher ones furthest.

  It has a face and moods. The eyes are short thick strokes, so an open eye, a
  happy arc and a squeezed chevron are one shape bending, and a mood flows in
  rather than swapping: a pointer rushing in makes them go wide, hovering makes
  them happy, and a poke (a click or a tap) squashes the whole Blob flat,
  squeezes its eyes shut and bounces two drops off its top that fall back in.
  Left alone it fidgets: looks around, hops, bobs its antenna.

  It has a little depth, still in goo: a lighter sheen drop on its upper side
  that slides against the lean, and a soft glow on the floor under it that
  squashes when it lands and shrinks when it hops. No gradient across the body.

  It can look to one side or turn its back, for someone who's away or busy: it
  twists round like goo, head first, and from behind it has a little tail
  (engines/turn.js).

  Change the seed and it morphs: lobes it no longer has melt back into the
  body, new ones bud out, and the eyes slide to their new places.

  It's built on the goo body (core/body.js). Every Blob has the same parts;
  the ones its seed doesn't use sit at size 0 inside the main lobe, which is
  what lets any Blob morph into any other.

    const { api } = mount(svg, gooBlob, { seed: "Ada", watch: true });
    api.setSeed("Bea");

  It's the shared character (engines/character.js) with no act of its own;
  Mascot is the same character playing states.

  Under reduced motion it holds still: no breathing, blinking, fidgeting or
  reacting, eyes ahead, and a new seed cuts to the new shape. The sheen and
  the glow stay.
*/
import { character } from "./character.js";

export { turnShape, narrow, GONE } from "./turn.js";
export { blobShape, blobCircles, blobSheen, blobGlow, eyeShape, eyePoints, BLOB } from "./character.js";

/**
 * @param {SVGSVGElement} svg  the Blob's svg; a server-drawn still copy inside it (.gk-blob-still) is hidden once this takes over
 * @param {import("../core/mount.js").Scope} scope
 * @param {{ seed: string | number, watch?: boolean, facing?: import("./turn.js").Facing }} options
 */
export function gooBlob(svg, scope, { seed, watch = true, facing = "front" }) {
  const { setSeed, setWatch, setFacing } = character(svg, scope, { seed, watch, facing, cls: "gk-blob" });
  return { setSeed, setWatch, setFacing };
}
