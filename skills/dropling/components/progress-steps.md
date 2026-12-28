# Progress Steps

Finished steps fuse into one bar, and the step you're on hangs off its end.

```bash
npx shadcn@latest add https://dropling.live/r/progress-steps.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { ProgressSteps } from "@/dropling/components/progress-steps/progress-steps";

const STEPS = [{ label: "Bag" }, { label: "Delivery" }, { label: "Payment" }];

/* value is the step you're on, from 0; STEPS.length means they're all done */
export function Checkout() {
  const [step, setStep] = useState(1);
  return (
    <>
      <ProgressSteps aria-label="Checkout" steps={STEPS} value={step} onStepSelect={setStep} />
      <button type="button" onClick={() => setStep((s) => Math.min(s + 1, STEPS.length))}>Continue</button>
    </>
  );
}
```

## When to use

- A checkout, sign-up or set-up that takes a few steps in order.
- Tracking something through fixed stages as it runs: a deploy, an upload, an order. progress moves the bar between them.

**Not for:** Picking one of a few views: use Tabs or Segmented Control.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `steps` | `{ label: string; description?: string }[]` | – | The steps, in order. A description is a line under the label. |
| `value` | `number` | – | The step you're on, from 0. steps.length means every step is done. |
| `progress` | `number` | `0` | How far into the current step, 0 to 1: the bar's end creeps towards it, for work you can measure (a build, an upload, a scroll). Shows from the second step on. |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | A row with the labels under the nodes, or a column with them beside. |
| `onStepSelect` | `(index: number) => void` | – | Makes the finished steps buttons that go back to them. |
| `aria-label / aria-labelledby` | `string` | – | Names the steps. |

## Keyboard

- **Tab:** With onStepSelect, moves through the finished steps. Without it, the steps aren't in the tab order.
- **Enter / Space:** Goes back to the focused finished step.

## Accessibility

- An ordered list (<ol>), so a screen reader says how many steps there are and where each one falls.
- The step you're on carries aria-current="step"; each finished step's label ends with a hidden ", done".
- Done, current and to come differ in shape as well as colour: a tick fused into the bar, a number hanging off its end on a neck, and an empty ring.
- With onStepSelect, finished steps are buttons named "Back to Shipping, done", at least 24 × 24 with their label.
- Moving between steps is up to the page: say what changed in a live region, or move focus to the new step's heading.
- progress is drawn only; if how far along matters, say it in text too ("Build 64%").

## Reduced motion

The bar jumps to its new end and the nodes appear and go at once, with no pour, gulp or ripple.
