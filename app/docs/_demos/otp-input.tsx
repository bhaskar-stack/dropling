"use client";

/* Live demos for OTP Input: the moments a code is typed in, so each digit
   budding off the last reads as the code growing. A whole code stays in cells
   while it's checked, and zips into one pill only once it's accepted. */

import { useId, useState } from "react";
import { OtpInput } from "../../../components/otp-input/otp-input";
import { DemoStage } from "../_shell/demo-stage";

const CHECK_MS = 700;   // how long the pretend server takes to look at a code

function Label({ id, title, hint, hintId }: { id: string; title: string; hint: string; hintId?: string }) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <span id={id} className="font-semibold">{title}</span>
      <span id={hintId} className="text-sm text-muted">{hint}</span>
    </div>
  );
}

/* sign-in: any code goes through after a moment's checking, and zips as it's accepted */
function Verify() {
  const id = useId();
  const [code, setCode] = useState("");
  const [state, setState] = useState<"typing" | "checking" | "done">("typing");
  const check = () => { setState("checking"); setTimeout(() => setState("done"), CHECK_MS); };
  return (
    <div className="flex flex-col items-center gap-5">
      <Label id={id} title="Check your phone" hint="Enter the 6-digit code we sent to •• 4821" />
      <OtpInput aria-labelledby={id} value={code} onValueChange={(v) => { setCode(v); setState("typing"); }} onComplete={check}
        disabled={state === "checking"} valid={state === "done"} validLabel="Signed in" />
      <p className="h-5 text-sm text-muted" aria-live="polite">
        {state === "checking" ? "Checking…" : state === "done" ? (
          <button type="button" className="font-medium text-fg underline underline-offset-2" onClick={() => { setCode(""); setState("typing"); }}>Start over</button>
        ) : "Didn't get it? Resend in 0:24"}
      </p>
    </div>
  );
}

/* the hero: a sign-in code */
export function Hero() {
  return <Verify />;
}

/* only one code works: the right one zips, a wrong one stays apart and shakes; changing it takes the red away */
function Wrong() {
  const id = useId(), hint = useId();
  const [code, setCode] = useState("");
  const [wrong, setWrong] = useState(false);
  return (
    <div className="flex flex-col items-center gap-5">
      <Label id={id} title="Two-step sign-in" hint={wrong ? "That code didn't work. Check it and try again." : "Only 482913 works here."} hintId={hint} />
      <OtpInput aria-labelledby={id} aria-describedby={hint} value={code} invalid={wrong} valid={code === "482913"}
        onValueChange={(v) => { setCode(v); setWrong(false); }}
        onComplete={(v) => setWrong(v !== "482913")} />
    </div>
  );
}

/* a code arriving by text: filling it in at once, as a phone's autofill does, brings the digits out a beat apart,
   and the right code zips once the last has landed */
function Autofill() {
  const id = useId();
  const [code, setCode] = useState("");
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex w-72 items-center gap-3 rounded-2xl border border-line bg-surface px-3 py-2.5 text-sm">
        <span className="flex-1 text-muted">Your code is <b className="font-semibold text-fg tabular-nums">739 204</b></span>
        <button type="button" className="rounded-full bg-fg px-3 py-1 text-xs font-medium text-bg" onClick={() => setCode(code ? "" : "739204")}>
          {code ? "Clear" : "Fill in"}
        </button>
      </div>
      <span id={id} className="sr-only">Verification code</span>
      <OtpInput aria-labelledby={id} value={code} onValueChange={setCode} valid={code === "739204"} />
    </div>
  );
}

/* letters too: a short room code, in capitals; any whole code finds a room */
function Room() {
  const id = useId();
  const [code, setCode] = useState("");
  return (
    <div className="flex flex-col items-center gap-5">
      <Label id={id} title="Join a room" hint="Type the 4-letter code on the host's screen" />
      <OtpInput aria-labelledby={id} length={4} mode="alphanumeric" value={code} onValueChange={setCode} valid={code.length === 4} validLabel="Joined" />
    </div>
  );
}

export function Demos() {
  return (
    <DemoStage scenes={[
      { name: "Sign in", note: "Type six digits: each buds off the last. The code stays in cells while it's checked, then zips into one pill and melts into its message.", demo: <Verify /> },
      { name: "Wrong code", note: "482913 zips. Any other code stays apart, shakes and turns red: a wrong code never joins.", demo: <Wrong /> },
      { name: "Autofill", note: "A code filled in at once comes out a digit at a time, then zips once the last has landed.", demo: <Autofill /> },
      { name: "Room code", note: "Letters and digits, in capitals; anything else is dropped.", demo: <Room /> },
    ]} />
  );
}
