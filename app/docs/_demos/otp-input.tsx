"use client";

/* Live demos for OTP Input: the moments a code is typed in, so each digit
   growing out of the caret reads as the code growing. A whole code reaches
   for itself while it's checked, zips into one pill only once it's accepted,
   and drips away when it's wrong. */

import { useId, useState } from "react";
import { OtpInput } from "../../../components/otp-input/otp-input";
import { DemoStage } from "../_shell/demo-stage";

const CHECK_MS = 1400;   // how long the pretend server takes to look at a code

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
        checking={state === "checking"} valid={state === "done"} validLabel="Signed in" />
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

/* only one code works: it's checked, then the right one zips and a wrong one drips away, clearing the field;
   typing again takes the red away */
function Wrong() {
  const id = useId(), hint = useId();
  const [code, setCode] = useState("");
  const [state, setState] = useState<"typing" | "checking" | "wrong">("typing");
  const check = (v: string) => { setState("checking"); setTimeout(() => setState(v === "482913" ? "typing" : "wrong"), CHECK_MS * 0.7); };
  return (
    <div className="flex flex-col items-center gap-5">
      <Label id={id} title="Two-step sign-in" hint="Only 482913 works here." hintId={hint} />
      <OtpInput aria-labelledby={id} aria-describedby={hint} value={code} onValueChange={(v) => { setCode(v); if (v) setState("typing"); }}
        onComplete={check} checking={state === "checking"} invalid={state === "wrong"} invalidLabel="That code didn't work. Try again."
        valid={code === "482913" && state !== "checking"} />
    </div>
  );
}

/* a card PIN: each digit melts into a dot a moment after it's typed */
function Pin() {
  const id = useId();
  const [pin, setPin] = useState("");
  const [state, setState] = useState<"typing" | "checking" | "done">("typing");
  return (
    <div className="flex flex-col items-center gap-5">
      <Label id={id} title="Enter your card PIN" hint="Any four digits unlock it here." />
      <OtpInput aria-labelledby={id} length={4} mask value={pin} onValueChange={(v) => { setPin(v); setState("typing"); }}
        onComplete={() => { setState("checking"); setTimeout(() => setState("done"), CHECK_MS * 0.6); }}
        checking={state === "checking"} valid={state === "done"} validLabel="Unlocked" />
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
      { name: "Sign in", note: "Type six digits: the caret is a bead on the last digit, and it swells into the next. While the code is checked the cells reach for each other without touching; then it zips into one pill and melts into its message. Click a digit, or press ←, to change it.", demo: <Verify /> },
      { name: "Wrong code", note: "482913 zips. Any other code drips: each cell lets a drop fall, the drops spread into a line, the error is written under it, and the field clears for another try.", demo: <Wrong /> },
      { name: "PIN", note: "With mask, each digit melts into a dot a moment after it's typed.", demo: <Pin /> },
      { name: "Autofill", note: "A code filled in at once comes out a digit at a time, then zips once the last has landed.", demo: <Autofill /> },
      { name: "Room code", note: "Letters and digits, in capitals; anything else is dropped.", demo: <Room /> },
    ]} />
  );
}
