import type { DocsEntry } from "./types";

export const progressStepsEntry: DocsEntry = {
  slug: "progress-steps",
  title: "Progress Steps",
  category: "Navigation",
  relationships: ["Growth"],
  summary: "Finished steps fuse into one bar, and the step you're on hangs off its end.",
  whenToUse: [
    "A checkout, sign-up or set-up that takes a few steps in order.",
    "Tracking something through fixed stages as it runs: a deploy, an upload, an order. progress moves the bar between them.",
  ],
  notFor: "Picking one of a few views: use Tabs or Segmented Control.",
  props: [
    { name: "steps", type: "{ label: string; description?: string }[]", description: "The steps, in order. A description is a line under the label." },
    { name: "value", type: "number", description: "The step you're on, from 0. steps.length means every step is done." },
    { name: "progress", type: "number", default: "0", description: "How far into the current step, 0 to 1: the bar's end creeps towards it, for work you can measure (a build, an upload, a scroll). Shows from the second step on." },
    { name: "orientation", type: "\"horizontal\" | \"vertical\"", default: "\"horizontal\"", description: "A row with the labels under the nodes, or a column with them beside." },
    { name: "onStepSelect", type: "(index: number) => void", description: "Makes the finished steps buttons that go back to them." },
    { name: "aria-label", type: "string", description: "Names the steps, unless aria-labelledby points at a visible heading." },
  ],
  keyboard: [
    { keys: "Tab", action: "With onStepSelect, moves through the finished steps. Without it, the steps aren't in the tab order." },
    { keys: "Enter / Space", action: "Goes back to the focused finished step." },
  ],
  accessibility: [
    "An ordered list (<ol>), so a screen reader says how many steps there are and where each one falls.",
    "The step you're on carries aria-current=\"step\"; each finished step's label ends with a hidden \", done\".",
    "Done, current and to come differ in shape as well as colour: a tick fused into the bar, a number hanging off its end on a neck, and an empty ring.",
    "With onStepSelect, finished steps are buttons named \"Back to Shipping, done\", at least 24 × 24 with their label.",
    "Moving between steps is up to the page: say what changed in a live region, or move focus to the new step's heading.",
    "progress is drawn only; if how far along matters, say it in text too (\"Build 64%\").",
  ],
  reducedMotion: "The bar jumps to its new end and the nodes appear and go at once, with no pour, gulp or ripple.",
  clip:
    "5 s on a checkout card: Continue twice (the bar pours on and gulps each step), Back once (it draws in and the step melts), " +
    "then Place order so the whole bar ripples.",
  files: [
    "components/progress-steps/progress-steps.tsx",
    "components/progress-steps/progress-steps.css",
    "engines/progress-steps.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
