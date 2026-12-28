# Password Field

Strength as one bar that fills as the password gets stronger, with no label to read.

```bash
npx shadcn@latest add https://dropling.live/r/password-field.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { PasswordField } from "@/dropling/components/password-field/password-field";

export function NewPassword() {
  const [password, setPassword] = useState("");
  return <PasswordField aria-label="New password" name="password" value={password} onValueChange={setPassword} />;
}

/* signing in: no strength to show */
export function CurrentPassword() {
  return <PasswordField aria-label="Password" name="password" autoComplete="current-password" meter={false} />;
}
```

## When to use

- Making a new password: sign-up, reset, change password.
- Anywhere people need to see what they typed before they send it.

**Not for:** Codes sent to people: use OTP Input. Signing in: turn the meter off.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `value` | `string` | – | Controlled value. Pair it with onValueChange. |
| `defaultValue` | `string` | `""` | Starting value when uncontrolled. |
| `onValueChange` | `(value: string) => void` | – | Every change. |
| `getStrength` | `(password: string) => number` | `guessStrength` | How strong a password is, 0 (empty) to 4. The built-in guess weighs length and kinds of character and keeps well-known passwords weak; pass a real estimator where it matters. |
| `strengthLabels` | `[string, string, string, string, string]` | `["", "Weak", "Fair", "Good", "Strong"]` | The word for each strength, 0 to 4. |
| `meter` | `boolean` | `true` | Show the strength meter. Turn it off for signing in. |
| `autoComplete` | `"new-password" \| "current-password"` | `"new-password"` | Tells password managers whether to suggest a new password or fill a saved one. |
| `placeholder` | `string` | – | A hint in the empty field. |
| `disabled` | `boolean` | `false` | Turns the field and its button off. |
| `name` | `string` | – | Submits the password with a form. |
| `aria-label / aria-labelledby` | `string` | – | Names the field. A <label> pointing at its id works too. |

## Keyboard

- **Tab:** Move to the field, then to the show-password button.
- **Space / Enter:** On the button: show or hide the password.

## Accessibility

- A real password input, so password managers and the browser's own tools work with it.
- The show-password button is labelled and says whether it's on with aria-pressed; pressing it keeps the caret in the field.
- The strength is read out as "Password strength: Good" when it changes (a polite live region), and describes the field.
- The bar is aria-hidden: the word says the same thing.
- Say what makes a password acceptable in text near the field, not only with the meter.

## Reduced motion

Segments light and go out at once, a jump of several lights them together, and the colour changes without fading.
