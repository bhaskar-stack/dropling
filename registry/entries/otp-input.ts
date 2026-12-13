import type { DocsEntry } from "./types";

export const otpInputEntry: DocsEntry = {
  slug: "otp-input",
  title: "OTP Input",
  category: "Inputs",
  relationships: ["Growth", "Commitment"],
  summary: "Each digit buds from the last, and an accepted code fuses into one.",
  whenToUse: [
    "One-time codes sent by text or email, and two-factor sign-in.",
    "Short fixed-length codes people copy from somewhere else: a room code, a gift card PIN.",
  ],
  notFor: "Passwords or codes of unknown length: use a text field.",
  props: [
    { name: "length", type: "number", default: "6", description: "How many characters the code has." },
    { name: "value", type: "string", description: "Controlled value. Pair it with onValueChange." },
    { name: "defaultValue", type: "string", default: '""', description: "Starting value when uncontrolled." },
    { name: "onValueChange", type: "(value: string) => void", description: "Every change, by typing, deleting, pasting or autofill." },
    { name: "onComplete", type: "(code: string) => void", description: "Called once the last character is in, with the whole code: check it here, then set valid or invalid." },
    { name: "mode", type: '"numeric" | "alphanumeric"', default: '"numeric"', description: "Digits only, or letters and digits, shown in capitals. Anything else typed or pasted is dropped." },
    { name: "valid", type: "boolean", default: "false", description: "The code was accepted: it zips into one pill. A whole code stays as separate cells until then, since joining is what says it worked." },
    { name: "validLabel", type: "ReactNode", default: '"Verified"', description: "What the pill says once the code is accepted: the characters melt into a tick and these words." },
    { name: "invalid", type: "boolean", default: "false", description: "The code was wrong: the ink turns to the danger colour and the row shakes once. A wrong code never joins." },
    { name: "disabled", type: "boolean", default: "false", description: "Turns the field off, while a code is being checked, say." },
    { name: "autoFocus", type: "boolean", default: "false", description: "Focus the field on mount, when the code is the only thing on the screen." },
    { name: "name", type: "string", description: "Submits the code with a form." },
    { name: "aria-label", type: "string", description: "Names the field, unless aria-labelledby points at a visible label." },
    { name: "aria-describedby", type: "string", description: "Points at the hint or the error, so it's read with the field." },
  ],
  keyboard: [
    { keys: "Tab", action: "Move focus to the code. It's one field, so it's one stop." },
    { keys: "0–9 (A–Z)", action: "Add a character after the last one." },
    { keys: "Backspace", action: "Take the last character away." },
    { keys: "⌘V / Ctrl+V", action: "Paste a whole code; spaces and dashes in it are dropped." },
  ],
  accessibility: [
    "It's a single text input with autocomplete=\"one-time-code\", so a code from a text message can be filled in by the phone, and screen readers read it as one field.",
    "inputMode is numeric for digits, so phones show the number pad.",
    "Name it with aria-label or aria-labelledby, and point aria-describedby at the hint or the error message.",
    "invalid sets aria-invalid; say what went wrong in text too, not with the colour and the shake alone.",
    "The cells, the ink and the drawn characters are aria-hidden; the value is the input's.",
    "The message on an accepted code is a role=\"status\" region, so it's announced when it appears.",
  ],
  reducedMotion:
    "Each cell fills at once, a pasted code fills all together, an accepted code closes into one pill without zipping across and its message replaces the characters at once, and a wrong code doesn't shake.",
  clip:
    "7 s loop on a sign-in screen: digits typed one at a time (each blob buds off the last and pulls free), " +
    "a wrong sixth digit leaves the code apart, red and shaking, two digits deleted melt back, and a paste fills the rest a beat apart and zips into one pill as it's accepted, the digits melting into a tick and \"Verified\".",
  files: [
    "components/otp-input/otp-input.tsx",
    "components/otp-input/otp-input.css",
    "engines/otp-input.js",
    "core/spring.js",
    "core/filter.js",
    "core/lifecycle.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
