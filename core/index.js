/* Everything the components share, from one place. */
export { spring, onFrame, animate, requestPaint, reduced, forceReducedMotion, SPRINGS } from "./spring.js";
export { paintAttr } from "./paint.js";
export { ensureGooFilter, gooFilterMarkup, GOO } from "./filter.js";
export { neck, fitNecks, NECK_WIDTH } from "./neck.js";
export { reach, fadeLife, bridge, REACH, BRIDGE } from "./reach.js";
export { bud, melt, pop, growIn, swallowScale, pulse, letGoShare, LIFE, LET_GO_CUT } from "./lifecycle.js";
export { mount } from "./mount.js";
export { holdFocusBead } from "./focus-bead.js";
export { rovingIndex } from "./roving.js";
export { body, skeleton, blend, rhythm, morph, buds, poseDistance, easeInOut, BODY } from "./body.js";
