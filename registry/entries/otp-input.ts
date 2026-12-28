import type { DocsEntry } from "./types";

export const otpInputEntry: DocsEntry = {
  slug: "otp-input",
  title: "OTP Input",
  category: "Inputs",
  relationships: ["Growth", "Commitment"],
  summary: "A one-time code field that shows checking and success in the code itself, not in a spinner beside it.",
  whenToUse: [
    "One-time codes sent by text or email, and two-factor sign-in.",
    "Short fixed-length codes people copy from somewhere else: a room code, a gift card PIN.",
    "A short PIN, with mask: each digit turns into a dot a moment after it’s typed.",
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
    { name: "checking", type: "boolean", default: "false", description: "The code is being checked: the cells reach for each other in a ripple, never touching, and it can’t be typed in. Set it from onComplete until you have an answer." },
    { name: "invalid", type: "boolean", default: "false", description: "The code was wrong: the ink turns to the danger colour, each cell drips, and the drops spread into a line under the row. The field then clears itself with onValueChange(\"\") for another try. A wrong code never joins." },
    { name: "invalidLabel", type: "ReactNode", description: "What’s written under the line when the code is wrong. Giving one keeps room for it under the row." },
    { name: "mask", type: "boolean", default: "false", description: "A PIN: each character melts into a dot a moment after it’s typed, and the field is a password field." },
    { name: "disabled", type: "boolean", default: "false", description: "Turns the field off, while a code is being checked, say." },
    { name: "autoFocus", type: "boolean", default: "false", description: "Focus the field on mount, when the code is the only thing on the screen." },
    { name: "name", type: "string", description: "Submits the code with a form." },
    { name: "aria-label / aria-labelledby", type: "string", description: "Names the field." },
    { name: "aria-describedby", type: "string", description: "Points at the hint or the error, so it’s read with the field." },
  ],
  keyboard: [
    { keys: "Tab", action: "Move focus to the code. It’s one field, so it’s one stop." },
    { keys: "0–9 (A–Z)", action: "Add a character after the last one." },
    { keys: "Backspace", action: "Take the last character away (or the one picked to change)." },
    { keys: "← →", action: "Pick a digit to change: the caret hangs under it, and the next character replaces it. → past the last, or Esc, goes back to the end." },
    { keys: "⌘V / Ctrl+V", action: "Paste a whole code; spaces and dashes in it are dropped." },
  ],
  accessibility: [
    "It’s a single text input with autocomplete=\"one-time-code\", so a code from a text message can be filled in by the phone, and screen readers read it as one field.",
    "inputMode is numeric for digits, so phones show the number pad.",
    "Name it with aria-label or aria-labelledby, and point aria-describedby at the hint or the error message.",
    "invalid sets aria-invalid, and invalidLabel is a role=\"alert\" region, so the error is announced; say what went wrong in words, not with the colour and the drip alone.",
    "A click on a digit, or ←, selects that one character in the input, so screen readers and the next key both work on it.",
    "With mask the input is type=\"password\", so the digits aren’t read out or kept by autofill.",
    "The cells, the ink and the drawn characters are aria-hidden; the value is the input’s.",
    "The message on an accepted code is a role=\"status\" region, so it’s announced when it appears.",
  ],
  reducedMotion:
    "Each cell fills at once and the caret’s bead holds still, a pasted code fills all together, checking draws the cells in without the ripple, an accepted code closes into one pill without zipping across and its message replaces the characters at once, a wrong code’s line is simply there with no drip, and a PIN’s digits turn to dots at once.",
  clip:
    "8 s loop on a sign-in screen: digits typed one at a time (the caret’s bead swells into each and pulls a new bead out of it), " +
    "← picks a digit to change, a wrong code ripples while it’s checked then drips into a red line and clears, and the right one ripples and zips into one pill, the digits melting into a tick and \"Signed in\".",
};
