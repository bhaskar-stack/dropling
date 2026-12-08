import type { DocsEntry } from "./types";

export const fileUploadEntry: DocsEntry = {
  slug: "file-upload",
  title: "File Upload",
  category: "Inputs",
  relationships: ["Attraction", "Commitment", "Growth"],
  summary: "The drop zone reaches for the file and swallows it, then the file buds into the list.",
  description:
    "Drag a file over the page and the zone wakes: it lifts a shade of grey and puts out an arm toward the file, longer and thicker the nearer it comes, wavering while it's far, like a feeler. " +
    "Bring the file over the zone and the arm folds back in as the zone swells to take it; drop it and the zone gulps. " +
    "It's all one window, the zone a panel inset in a card: the card grows down to fit each file, and the file's icon buds out of the zone's bottom edge and slides into its place on a neck that lets go on the way. " +
    "While it uploads, a bead of ink runs along under the file's name, its head fizzing with little drops that break off and run back in. " +
    "When it's done, the bar runs back into the file's icon and gathers there into one round drop, which becomes the tick. If it fails, the bar runs back to nothing and a retry button appears.",
  props: [
    { name: "files", type: "FileUploadItem[]", description: "The files to list, newest first: { id, name, size?, type?, progress?, error? }. progress runs 0 to 1; leave it out for a file that's already there." },
    { name: "onFilesAdded", type: "(files: File[]) => void", description: "Files dropped or picked that match accept. Add them to files and start uploading; this component doesn't upload." },
    { name: "onFilesRejected", type: "(files: File[]) => void", description: "Dropped files that don't match accept." },
    { name: "onRemove", type: "(id: string) => void", description: "Gives each row a remove button." },
    { name: "onRetry", type: "(id: string) => void", description: "Gives a failed row a retry button. Clear its error and set its progress back to 0." },
    { name: "onClear", type: "() => void", description: "Gives the list a Clear all button, beside the file count." },
    { name: "accept", type: "string", description: "As on <input type=\"file\">, like \".pdf,image/*\". Dropped files are checked against it too." },
    { name: "multiple", type: "boolean", default: "true", description: "Takes several files at once. Off, it takes the first." },
    { name: "disabled", type: "boolean", default: "false", description: "Takes no files, and doesn't reach for dragged ones." },
    { name: "label", type: "ReactNode", default: "\"Drop files here\"", description: "The zone's main line, before \"or browse\"." },
    { name: "hint", type: "ReactNode", description: "A line under it: what it takes, and how big." },
    { name: "browseLabel", type: "string", default: "\"browse\"", description: "The browse button's text." },
    { name: "removeLabel", type: "(name: string) => string", default: "Remove {name}", description: "The remove button's accessible name." },
    { name: "name / id", type: "string", description: "On the file input, for a form or a <label htmlFor>." },
    { name: "ref", type: "Ref<FileUploadHandle>", description: "carry(x, y, size) and release(x, y, files), to drag something to it by hand from elsewhere on the page: the pill is drawn as goo the zone reaches for, and swallowed when let go touching it. carry returns whether it's over the zone, so the page can lift its own copy of the pill there." },
  ],
  keyboard: [
    { keys: "Tab", action: "To the browse button, Clear all, then each file's retry and remove buttons." },
    { keys: "Enter / Space", action: "On browse, opens the file picker. On remove, removes the file; focus moves to the next file's remove button. On Clear all, empties the list; focus goes to browse." },
  ],
  accessibility: [
    "Browse is a real <button> that opens a native file input, so picking files works from the keyboard and with screen readers; dragging is an extra.",
    "Each file still uploading has a progressbar named after it. A polite live region says when a file finishes or fails; the percentages aren't read out.",
    "Removing a file moves focus to the next file's remove button (or the one before, or browse), so it isn't lost.",
    "A file dragged over the page outside the zone isn't opened in the tab when it's let go.",
    "The surfaces, the arm and the progress ink are drawn in aria-hidden layers; the zone and rows hold the real text.",
  ],
  reducedMotion:
    "The zone tints and swells for a dragged file, but doesn't reach for it or gulp. Files appear in their rows at once, the bar's head doesn't fizz, and the tick appears when a file is done.",
  clip:
    "8 s loop: a file is dragged in from the corner (the zone tints and reaches for it), over the zone (it swells), and dropped (it gulps); " +
    "two files bud out into the list, their bars run along at different paces, and each runs back into its icon to become the tick.",
  files: [
    "components/file-upload/file-upload.tsx",
    "components/file-upload/file-upload.css",
    "engines/file-upload.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/reach.js",
    "core/lifecycle.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
