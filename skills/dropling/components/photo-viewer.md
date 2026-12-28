# Photo Viewer

Open a photo full size out of its thumbnail, and close it back into its place in the grid.

```bash
npx shadcn@latest add https://dropling.live/r/photo-viewer.json
```

## Example

```tsx
import { PhotoViewer } from "@/dropling/components/photo-viewer/photo-viewer";

export function Album() {
  return (
    <PhotoViewer
      aria-label="Lisbon"
      photos={[
        { src: "/harbour.jpg", alt: "Boats in the harbour at dusk", caption: "Harbour", width: 1600, height: 1200 },
        { src: "/tram.jpg", alt: "A yellow tram on a steep street", caption: "Tram 28", width: 1600, height: 1200 },
      ]}
    />
  );
}
```

## When to use

- Photos that are small where they live, in a grid, a message or a listing, and worth seeing whole.
- On a phone: swipe sideways for the next photo, or pull it down to put it back. A mouse can drag it the same way.
- Where it matters which one you opened: the slot keeps a drop while it's out, and it drips back into the same place.
- Anything flat and tall or wide that's read, not just looked at, such as receipts, scans or screenshots. It opens in its own shape.

**Not for:** Paging through photos that are already big (use Pagination Dots), or content that isn't a picture (use Expandable Card).

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `photos` | `{ src: string; alt: string; thumb?: string; caption?: ReactNode; width?: number; height?: number }[]` | – | The photos, in order. alt names the thumbnail's button and the open photo. A thumb is the smaller file for the grid; the open photo starts as it and sharpens once src is in. With width and height it opens in its own shape straight away; without them, its shape is read from the thumbnail. |
| `index` | `number \| null` | – | The photo open, or null. With onIndexChange, controlled. |
| `defaultIndex` | `number \| null` | `null` | The photo open at first, uncontrolled. |
| `onIndexChange` | `(index: number \| null) => void` | – | A photo opened, another was picked, or it closed (null). |
| `children` | `(thumbs: ReactNode) => ReactNode` | – | Place the thumbnails yourself: you get them as one grid to put anywhere inside, such as in a chat message. The photo opens over the component's whole box. |
| `columns` | `number` | `3` | Thumbnails to a row. |
| `aria-label` | `string` | `"Photos"` | Names the thumbnails' list. |

## Keyboard

- **Tab:** Move through the thumbnails; each is a button.
- **Enter / Space:** Open the photo. Focus goes into the viewer.
- **← / →:** The previous or the next photo. Stops at the ends.
- **Home / End:** The first or the last photo.
- **Esc:** Close. Focus goes back to the photo's thumbnail.

## Accessibility

- Each thumbnail is a button named by its photo's alt, with aria-haspopup="dialog".
- Open, the viewer is a dialog named "Photo 3 of 8" with the photo's alt, and described by its caption. Moving to another photo says the new one in a live region.
- Swiping isn't the only way to do anything: the arrows and Close do the same with a tap, a click or a key.
- While a photo's open, what's under it is inert, so focus can't land behind the scrim. Closing hands focus back to the thumbnail it came from.
- Previous and Next stay focusable at the ends, marked aria-disabled, so focus is never dropped.
- The flight layer (the photo in motion, the neck and the drop) is aria-hidden.

## Reduced motion

The photo appears full size and goes back at once: no swell, no blob, no neck, no flood and no pop. It still follows a swipe. The drop marks its slot from the start, and the scrim and the controls show without fading.
