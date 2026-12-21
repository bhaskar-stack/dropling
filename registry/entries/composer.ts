import type { DocsEntry } from "./types";

export const composerEntry: DocsEntry = {
  slug: "composer",
  title: "Composer",
  category: "Inputs",
  relationships: ["Origin", "Belonging", "Growth"],
  summary: "A message field that takes attachments: what you pick pours out of its button into a tray, then drops into the field and stays joined to it.",
  whenToUse: [
    "A chat or comment field where people attach photos, files or where they are.",
    "An assistant's prompt that takes something to ask about.",
  ],
  notFor: "A plain text field with nothing to attach (use an input), or uploading many files at once (use File Upload).",
  props: [
    { name: "kinds", type: "{ label: string; icon: IconSvgElement; tray?: (t) => ReactNode; onSelect?: (t) => void }[]", description: "What can be attached. A kind with a tray pours one up out of the attach button to choose from (ComposerPhotos, ComposerFiles and ComposerLocation are ready-made; ComposerFileIcon draws a file with its type on a badge in its colour); one without does its thing at once. Both get t.attach(items, from), t.send(items, from) (straight to the chat, as a location goes) and t.close()." },
    { name: "onSend", type: "({ text, attachments }) => void", description: "Sent, with Enter or the send button: the text and what was attached. The field empties." },
    { name: "placeholder", type: "string", default: "\"Message\"", description: "What the empty field says." },
    { name: "label", type: "string", default: "\"Message\"", description: "The field's name, read out." },
    { name: "onOverlayChange", type: "(open: boolean) => void", description: "The kinds or a tray are over the thread, or no longer: a chance to dim what's under them." },
  ],
  keyboard: [
    { keys: "Enter", action: "In the field: send." },
    { keys: "Tab", action: "Through the attach button, the field, the send button, and what's attached (each one's remove button)." },
    { keys: "Enter / Space", action: "On the attach button: the kinds rise out of it (Action Button's keys). In a tray: pick a photo, add, share." },
    { keys: "Esc", action: "In a tray: pour it back into the button, and focus goes back there." },
  ],
  accessibility: [
    "The field is a labelled text input; the send button is named and off while there's nothing to send.",
    "What's attached is a list named Attached; each has a remove button named for it (\"Remove Kitchen\").",
    "A tray is a group named by its kind and takes focus when it opens; photos are toggle buttons (aria-pressed) and files a Checkbox List, and the location readout is a polite live region.",
    "The goo is aria-hidden and takes no pointer events; the photos are never goo, only the shapes under them.",
  ],
  reducedMotion: "Trays are simply there and gone, attachments appear and go at once, nothing lifts on send, and the location drop goes straight to your spot.",
  clip:
    "8 s loop on a chat: + is pressed and the kinds rise and run along over the field; Photos is picked and a tray pours up out of the button, held to it on a neck; " +
    "two photos are picked and added, and each buds off the tray and drops into the field, which grows a pocket to hold them; Send, and a drop lifts off the field as the photos join the thread.",
  files: [
    "components/composer/composer.tsx",
    "components/composer/composer.css",
    "engines/composer.js",
    "components/action-button/action-button.tsx",
    "components/checkbox-list/checkbox-list.tsx",
    "components/checkbox-list/checkbox-list.css",
    "engines/checkbox-list.js",
    "components/action-button/action-button.css",
    "engines/action-button.js",
    "engines/popover-hints.js",
    "components/popover/hints.css",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
