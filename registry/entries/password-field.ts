import type { DocsEntry } from "./types";

export const passwordFieldEntry: DocsEntry = {
  slug: "password-field",
  title: "Password Field",
  category: "Inputs",
  relationships: ["Growth", "Removal"],
  summary: "Strength as one bar that fills as the password gets stronger, with no label to read.",
  whenToUse: [
    "Making a new password: sign-up, reset, change password.",
    "Anywhere people need to see what they typed before they send it.",
  ],
  notFor: "Codes sent to people: use OTP Input. Signing in: turn the meter off.",
  props: [
    { name: "value", type: "string", description: "Controlled value. Pair it with onValueChange." },
    { name: "defaultValue", type: "string", default: '""', description: "Starting value when uncontrolled." },
    { name: "onValueChange", type: "(value: string) => void", description: "Every change." },
    { name: "getStrength", type: "(password: string) => number", default: "guessStrength", description: "How strong a password is, 0 (empty) to 4. The built-in guess weighs length and kinds of character and keeps well-known passwords weak; pass a real estimator where it matters." },
    { name: "strengthLabels", type: "[string, string, string, string, string]", default: '["", "Weak", "Fair", "Good", "Strong"]', description: "The word for each strength, 0 to 4." },
    { name: "meter", type: "boolean", default: "true", description: "Show the strength meter. Turn it off for signing in." },
    { name: "autoComplete", type: '"new-password" | "current-password"', default: '"new-password"', description: "Tells password managers whether to suggest a new password or fill a saved one." },
    { name: "placeholder", type: "string", description: "A hint in the empty field." },
    { name: "disabled", type: "boolean", default: "false", description: "Turns the field and its button off." },
    { name: "name", type: "string", description: "Submits the password with a form." },
    { name: "aria-label", type: "string", description: "Names the field, unless a <label> or aria-labelledby does." },
  ],
  keyboard: [
    { keys: "Tab", action: "Move to the field, then to the show-password button." },
    { keys: "Space / Enter", action: "On the button: show or hide the password." },
  ],
  accessibility: [
    "A real password input, so password managers and the browser's own tools work with it.",
    "The show-password button is labelled and says whether it's on with aria-pressed; pressing it keeps the caret in the field.",
    "The strength is read out as \"Password strength: Good\" when it changes (a polite live region), and describes the field.",
    "The bar is aria-hidden: the word says the same thing.",
    "Say what makes a password acceptable in text near the field, not only with the meter.",
  ],
  reducedMotion: "Segments light and go out at once, a jump of several lights them together, and the colour changes without fading.",
  clip:
    "6 s loop on a sign-up form: a password typed in (the bar buds a segment at a time, red to rose), a few characters deleted (the last segment melts back), " +
    "then a suggested password fills it and the rest come out one after another into one bar.",
  files: [
    "components/password-field/password-field.tsx",
    "components/password-field/password-field.css",
    "engines/password-field.js",
    "core/spring.js",
    "core/filter.js",
    "core/lifecycle.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
