# Composer

A message field that takes attachments: what you pick pours out of its button into a tray, then drops into the field and stays joined to it.

```bash
npx shadcn@latest add https://dropling.live/r/composer.json
```

## Example

```tsx
"use client";

import { File01Icon, Image01Icon } from "@hugeicons/core-free-icons";
import { Composer, ComposerFiles, ComposerPhotos } from "@/dropling/components/composer/composer";

export function MessageBox({ onSend }: { onSend: (text: string, attached: string[]) => void }) {
  return (
    <Composer
      placeholder="Message Ana"
      onSend={({ text, attachments }) => onSend(text, attachments.map((a) => a.id))}
      kinds={[
        {
          label: "Photos",
          icon: Image01Icon,
          tray: (t) => <ComposerPhotos {...t} photos={[{ id: "p1", label: "Harbour", thumb: <img src="/harbour.jpg" alt="" /> }]} />,
        },
        {
          label: "Files",
          icon: File01Icon,
          tray: (t) => <ComposerFiles {...t} files={[{ id: "f1", name: "Lease.pdf", meta: "240 KB", type: "PDF", tint: "#c2410c" }]} />,
        },
      ]}
    />
  );
}
```

## When to use

- A chat or comment field where people attach photos, files or where they are.
- An assistant's prompt that takes something to ask about.

**Not for:** A plain text field with nothing to attach (use an input), or uploading many files at once (use File Upload).

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `kinds` | `{ label: string; icon: IconSvgElement; tray?: (t) => ReactNode; onSelect?: (t) => void }[]` | – | What can be attached. A kind with a tray pours one up out of the attach button to choose from (ComposerPhotos, ComposerFiles and ComposerLocation are ready-made; ComposerFileIcon draws a file with its type on a badge in its colour); one without does its thing at once. Both get t.attach(items, from), t.send(items, from) (straight to the chat, as a location goes) and t.close(). |
| `onSend` | `({ text, attachments }) => void` | – | Sent, with Enter or the send button: the text and what was attached. The field empties. |
| `placeholder` | `string` | `"Message"` | What the empty field says. |
| `label` | `string` | `"Message"` | The field's name, read out. |
| `onOverlayChange` | `(open: boolean) => void` | – | The kinds or a tray are over the thread, or no longer: a chance to dim what's under them. |

## Keyboard

- **Enter:** In the field: send.
- **Tab:** Through the attach button, the field, the send button, and what's attached (each one's remove button).
- **Enter / Space:** On the attach button: the kinds rise out of it (Action Button's keys). In a tray: pick a photo, add, share.
- **Esc:** In a tray: pour it back into the button, and focus goes back there.

## Accessibility

- The field is a labelled text input; the send button is named and off while there's nothing to send.
- What's attached is a list named Attached; each has a remove button named for it ("Remove Kitchen").
- A tray is a group named by its kind and takes focus when it opens; photos are toggle buttons (aria-pressed) and files a Checkbox List, and the location readout is a polite live region.
- The goo is aria-hidden and takes no pointer events; the photos are never goo, only the shapes under them.

## Reduced motion

Trays are simply there and gone, attachments appear and go at once, nothing lifts on send, and the location drop goes straight to your spot.
