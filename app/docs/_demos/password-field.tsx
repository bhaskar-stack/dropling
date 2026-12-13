"use client";

/* Live demos for Password Field: the moments a password is made, each with
   something that follows its strength, so the bar growing a segment at a time
   reads as the password getting stronger. */

import { useId, useState, type ReactNode } from "react";
import { PasswordField, guessStrength } from "../../../components/password-field/password-field";
import { DemoStage } from "../_shell/demo-stage";

function Field({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      {children(id)}
    </div>
  );
}
const Button = ({ on, children }: { on: boolean; children: ReactNode }) => (
  <button type="button" disabled={!on} className="h-10 rounded-full bg-fg text-sm font-medium text-bg transition-opacity duration-200 disabled:opacity-30">{children}</button>
);

/* sign-up: the account can be made once the password is good */
function SignUp() {
  const [pw, setPw] = useState("");
  return (
    <div className="flex w-80 flex-col gap-4">
      <Field label="Email">{(id) => <input id={id} type="email" defaultValue="sam@studio.co" className="h-11 rounded-full bg-surface px-[18px] text-[15px] shadow-[0_0_0_1px_var(--color-line)] outline-none" />}</Field>
      <Field label="Password">{(id) => <PasswordField id={id} value={pw} onValueChange={setPw} placeholder="At least 10 characters" />}</Field>
      <Button on={guessStrength(pw) >= 3}>Create account</Button>
    </div>
  );
}

/* the hero: a sign-up form */
export function Hero() {
  return <SignUp />;
}

/* a new password with the rules listed: each rule ticks as it's met */
const RULES = [
  { says: "10 characters or more", met: (p: string) => p.length >= 10 },
  { says: "A capital and a small letter", met: (p: string) => /[A-Z]/.test(p) && /[a-z]/.test(p) },
  { says: "A number", met: (p: string) => /\d/.test(p) },
  { says: "A symbol, such as ! or #", met: (p: string) => /[^A-Za-z0-9]/.test(p) },
];
function Rules() {
  const [pw, setPw] = useState("Sunny");
  return (
    <div className="flex w-80 flex-col gap-3">
      <Field label="New password">{(id) => <PasswordField id={id} value={pw} onValueChange={setPw} />}</Field>
      <ul className="flex flex-col gap-1.5 text-sm">
        {RULES.map((r) => {
          const met = r.met(pw);
          return (
            <li key={r.says} className={`flex items-center gap-2 transition-colors ${met ? "text-fg" : "text-muted"}`}>
              <span className={`grid size-4 place-items-center rounded-full text-[10px] transition-colors ${met ? "bg-fg text-bg" : "bg-line"}`} aria-hidden="true">{met ? "✓" : ""}</span>
              {r.says}<span className="sr-only">{met ? " (done)" : " (not yet)"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* a suggested password: filled in at once, so the bar grows a segment at a time */
const ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!#$%&*+?";
const suggest = () => Array.from(crypto.getRandomValues(new Uint32Array(18)), (n) => ALPHABET[n % ALPHABET.length]).join("");
function Generate() {
  const [pw, setPw] = useState("");
  return (
    <div className="flex w-80 flex-col gap-3">
      <Field label="Password">{(id) => <PasswordField id={id} value={pw} onValueChange={setPw} />}</Field>
      <div className="flex justify-between text-sm">
        <button type="button" className="font-medium text-fg underline underline-offset-2" onClick={() => setPw(suggest())}>Suggest a strong password</button>
        <button type="button" className="text-muted disabled:opacity-0" disabled={!pw} onClick={() => setPw("")}>Clear</button>
      </div>
    </div>
  );
}

/* a passphrase: scored by its words rather than its characters, with words of its own */
const words = (p: string) => p.trim().split(/[\s-]+/).filter((w) => w.length >= 3).length;
function Passphrase() {
  const [pw, setPw] = useState("copper lantern");
  return (
    <div className="flex w-80 flex-col gap-2">
      <Field label="Wi-Fi passphrase">{(id) => (
        <PasswordField id={id} value={pw} onValueChange={setPw} getStrength={(p) => (p ? Math.max(1, Math.min(4, words(p))) : 0)}
          strengthLabels={["", "One word", "Two words", "Three words", "Four or more"]} />
      )}</Field>
      <p className="px-1 text-sm text-muted">Four random words are easy to type and hard to guess.</p>
    </div>
  );
}

/* signing in: no meter, since the password already exists */
function SignIn() {
  return (
    <div className="flex w-80 flex-col gap-4">
      <Field label="Password">{(id) => <PasswordField id={id} meter={false} autoComplete="current-password" defaultValue="hunter2-but-longer" />}</Field>
      <Button on>Sign in</Button>
    </div>
  );
}

export function Demos() {
  return (
    <DemoStage scenes={[
      { name: "Sign up", note: "Type a password: each stronger step buds a segment off the end of the bar. Create account wakes at Good.", demo: <SignUp /> },
      { name: "Rules", note: "Each rule ticks as it's met, and the bar grows with them. Delete a few characters and it melts back.", demo: <Rules /> },
      { name: "Suggest", note: "A suggested password lands at once: the segments come out one after another and fuse into one bar.", demo: <Generate /> },
      { name: "Passphrase", note: "Scored by words, not characters, with words of its own: add a third word and a fourth.", demo: <Passphrase /> },
      { name: "Sign in", note: "With meter off it's a plain password field with a button to show what's typed.", demo: <SignIn /> },
    ]} />
  );
}
