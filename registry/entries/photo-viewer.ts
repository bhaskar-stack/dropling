import type { DocsEntry } from "./types";

export const photoViewerEntry: DocsEntry = {
  slug: "photo-viewer",
  title: "Photo Viewer",
  category: "Feedback and overlays",
  relationships: ["Origin", "Letting go", "Commitment"],
  summary: "Open a photo full size out of its thumbnail, and close it back into its place in the grid.",
  whenToUse: [
    "Photos that are small where they live, in a grid, a message or a listing, and worth seeing whole.",
    "On a phone: swipe sideways for the next photo, or pull it down to put it back. A mouse can drag it the same way.",
    "Where it matters which one you opened: the slot keeps a drop while it’s out, and it drips back into the same place.",
    "Anything flat and tall or wide that’s read, not just looked at, such as receipts, scans or screenshots. It opens in its own shape.",
  ],
  notFor: "Paging through photos that are already big (use Pagination Dots), or content that isn’t a picture (use Expandable Card).",
  props: [
    { name: "photos", type: "{ src: string; alt: string; thumb?: string; caption?: ReactNode; width?: number; height?: number }[]", description: "The photos, in order. alt names the thumbnail’s button and the open photo. A thumb is the smaller file for the grid; the open photo starts as it and sharpens once src is in. With width and height it opens in its own shape straight away; without them, its shape is read from the thumbnail." },
    { name: "index", type: "number | null", description: "The photo open, or null. With onIndexChange, controlled." },
    { name: "defaultIndex", type: "number | null", default: "null", description: "The photo open at first, uncontrolled." },
    { name: "onIndexChange", type: "(index: number | null) => void", description: "A photo opened, another was picked, or it closed (null)." },
    { name: "children", type: "(thumbs: ReactNode) => ReactNode", description: "Place the thumbnails yourself: you get them as one grid to put anywhere inside, such as in a chat message. The photo opens over the component’s whole box." },
    { name: "columns", type: "number", default: "3", description: "Thumbnails to a row." },
    { name: "aria-label", type: "string", default: "\"Photos\"", description: "Names the thumbnails’ list." },
  ],
  keyboard: [
    { keys: "Tab", action: "Move through the thumbnails; each is a button." },
    { keys: "Enter / Space", action: "Open the photo. Focus goes into the viewer." },
    { keys: "← / →", action: "The previous or the next photo. Stops at the ends." },
    { keys: "Home / End", action: "The first or the last photo." },
    { keys: "Esc", action: "Close. Focus goes back to the photo’s thumbnail." },
  ],
  accessibility: [
    "Each thumbnail is a button named by its photo’s alt, with aria-haspopup=\"dialog\".",
    "Open, the viewer is a dialog named \"Photo 3 of 8\" with the photo’s alt, and described by its caption. Moving to another photo says the new one in a live region.",
    "Swiping isn’t the only way to do anything: the arrows and Close do the same with a tap, a click or a key.",
    "While a photo’s open, what’s under it is inert, so focus can’t land behind the scrim. Closing hands focus back to the thumbnail it came from.",
    "Previous and Next stay focusable at the ends, marked aria-disabled, so focus is never dropped.",
    "The flight layer (the photo in motion, the neck and the drop) is aria-hidden.",
  ],
  reducedMotion: "The photo appears full size and goes back at once: no swell, no blob, no neck, no flood and no pop. It still follows a swipe. The drop marks its slot from the start, and the scrim and the controls show without fading.",
  clip:
    "8 s loop on the album: a tap swells Tram 28’s thumbnail and a blob of it lifts out on a thick neck that stretches and snaps, " +
    "leaving a drop in the slot; the blob floods out into the full photo, drips running ahead of its edge, and settles sharp; " +
    "→ gathers it back and drips it home as the harbour pours out of its own slot; Esc and it drips home and settles back into its thumbnail with a pop.",
};
