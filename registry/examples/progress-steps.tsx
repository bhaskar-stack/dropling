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
