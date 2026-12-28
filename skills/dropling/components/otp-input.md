# OTP Input

A one-time code field that shows checking and success in the code itself, not in a spinner beside it.

```bash
npx shadcn@latest add https://dropling.live/r/otp-input.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { OtpInput } from "@/dropling/components/otp-input/otp-input";

export function Verify({ check }: { check: (code: string) => Promise<boolean> }) {
  const [status, setStatus] = useState<"typing" | "checking" | "valid" | "invalid">("typing");
  return (
    <OtpInput
      aria-label="6-digit code"
      onValueChange={() => setStatus("typing")}
      onComplete={async (code) => {
        setStatus("checking");
        setStatus((await check(code)) ? "valid" : "invalid");
      }}
      checking={status === "checking"}
      valid={status === "valid"}
      invalid={status === "invalid"}
      invalidLabel="That code didn't match"
    />
  );
}
```

## When to use

- One-time codes sent by text or email, and two-factor sign-in.
- Short fixed-length codes people copy from somewhere else: a room code, a gift card PIN.
- A short PIN, with mask: each digit turns into a dot a moment after it's typed.

**Not for:** Passwords or codes of unknown length: use a text field.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `length` | `number` | `6` | How many characters the code has. |
| `value` | `string` | – | Controlled value. Pair it with onValueChange. |
| `defaultValue` | `string` | `""` | Starting value when uncontrolled. |
| `onValueChange` | `(value: string) => void` | – | Every change, by typing, deleting, pasting or autofill. |
| `onComplete` | `(code: string) => void` | – | Called once the last character is in, with the whole code: check it here, then set valid or invalid. |
| `mode` | `"numeric" \| "alphanumeric"` | `"numeric"` | Digits only, or letters and digits, shown in capitals. Anything else typed or pasted is dropped. |
| `valid` | `boolean` | `false` | The code was accepted: it zips into one pill. A whole code stays as separate cells until then, since joining is what says it worked. |
| `validLabel` | `ReactNode` | `"Verified"` | What the pill says once the code is accepted: the characters melt into a tick and these words. |
| `checking` | `boolean` | `false` | The code is being checked: the cells reach for each other in a ripple, never touching, and it can't be typed in. Set it from onComplete until you have an answer. |
| `invalid` | `boolean` | `false` | The code was wrong: the ink turns to the danger colour, each cell drips, and the drops spread into a line under the row. The field then clears itself with onValueChange("") for another try. A wrong code never joins. |
| `invalidLabel` | `ReactNode` | – | What's written under the line when the code is wrong. Giving one keeps room for it under the row. |
| `mask` | `boolean` | `false` | A PIN: each character melts into a dot a moment after it's typed, and the field is a password field. |
| `disabled` | `boolean` | `false` | Turns the field off, while a code is being checked, say. |
| `autoFocus` | `boolean` | `false` | Focus the field on mount, when the code is the only thing on the screen. |
| `name` | `string` | – | Submits the code with a form. |
| `aria-label / aria-labelledby` | `string` | – | Names the field. |
| `aria-describedby` | `string` | – | Points at the hint or the error, so it's read with the field. |

## Keyboard

- **Tab:** Move focus to the code. It's one field, so it's one stop.
- **0–9 (A–Z):** Add a character after the last one.
- **Backspace:** Take the last character away (or the one picked to change).
- **← →:** Pick a digit to change: the caret hangs under it, and the next character replaces it. → past the last, or Esc, goes back to the end.
- **⌘V / Ctrl+V:** Paste a whole code; spaces and dashes in it are dropped.

## Accessibility

- It's a single text input with autocomplete="one-time-code", so a code from a text message can be filled in by the phone, and screen readers read it as one field.
- inputMode is numeric for digits, so phones show the number pad.
- Name it with aria-label or aria-labelledby, and point aria-describedby at the hint or the error message.
- invalid sets aria-invalid, and invalidLabel is a role="alert" region, so the error is announced; say what went wrong in words, not with the colour and the drip alone.
- A click on a digit, or ←, selects that one character in the input, so screen readers and the next key both work on it.
- With mask the input is type="password", so the digits aren't read out or kept by autofill.
- The cells, the ink and the drawn characters are aria-hidden; the value is the input's.
- The message on an accepted code is a role="status" region, so it's announced when it appears.

## Reduced motion

Each cell fills at once and the caret's bead holds still, a pasted code fills all together, checking draws the cells in without the ripple, an accepted code closes into one pill without zipping across and its message replaces the characters at once, a wrong code's line is simply there with no drip, and a PIN's digits turn to dots at once.
