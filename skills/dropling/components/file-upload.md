# File Upload

A drop zone that shows it will take the file, then adds it to the list where you can see it.

```bash
npx shadcn@latest add https://dropling.live/r/file-upload.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { FileUpload, type FileUploadItem } from "@/dropling/components/file-upload/file-upload";

/* it shows the files and their progress; the uploading is yours. Set progress (0 to 1) as each one goes, or error if it fails */
export function Receipts({ upload }: { upload: (file: File, onProgress: (p: number) => void) => Promise<void> }) {
  const [files, setFiles] = useState<FileUploadItem[]>([]);
  const change = (id: string, to: Partial<FileUploadItem>) => setFiles((all) => all.map((f) => (f.id === id ? { ...f, ...to } : f)));

  const add = (picked: File[]) => picked.forEach((file) => {
    const id = crypto.randomUUID();
    setFiles((all) => [{ id, name: file.name, size: file.size, type: file.type, progress: 0 }, ...all]);
    upload(file, (progress) => change(id, { progress })).then(() => change(id, { progress: 1 }), () => change(id, { error: "Didn't upload" }));
  });

  return (
    <FileUpload
      files={files}
      accept="image/*,.pdf"
      hint="Images or PDF"
      onFilesAdded={add}
      onRemove={(id) => setFiles((all) => all.filter((f) => f.id !== id))}
    />
  );
}
```

## When to use

- Adding files to a form or a message: attachments, photos, documents.
- Several files at once, each with its own progress.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `files` | `FileUploadItem[]` | – | The files to list, newest first: { id, name, size?, type?, progress?, error? }. progress runs 0 to 1; leave it out for a file that's already there. |
| `onFilesAdded` | `(files: File[]) => void` | – | Files dropped or picked that match accept. Add them to files and start uploading; this component doesn't upload. |
| `onFilesRejected` | `(files: File[]) => void` | – | Dropped files that don't match accept. |
| `onRemove` | `(id: string) => void` | – | Gives each row a remove button. |
| `onRetry` | `(id: string) => void` | – | Gives a failed row a retry button. Clear its error and set its progress back to 0. |
| `onClear` | `() => void` | – | Gives the list a Clear all button, beside the file count. |
| `accept` | `string` | – | As on <input type="file">, like ".pdf,image/*". Dropped files are checked against it too. |
| `multiple` | `boolean` | `true` | Takes several files at once. Off, it takes the first. |
| `disabled` | `boolean` | `false` | Takes no files, and doesn't reach for dragged ones. |
| `label` | `ReactNode` | `"Drop files here"` | The zone's main line, before "or browse". |
| `hint` | `ReactNode` | – | A line under it: what it takes, and how big. |
| `browseLabel` | `string` | `"browse"` | The browse button's text. |
| `removeLabel` | `(name: string) => string` | `Remove {name}` | The remove button's accessible name. |
| `name / id` | `string` | – | On the file input, for a form or a <label htmlFor>. |
| `ref` | `Ref<FileUploadHandle>` | – | carry(x, y, size) and release(x, y, files), to drag something to it by hand from elsewhere on the page: the pill is drawn as goo the zone reaches for, and swallowed when let go touching it. carry returns whether it's over the zone, so the page can lift its own copy of the pill there. |

## Keyboard

- **Tab:** To the browse button, Clear all, then each file's retry and remove buttons.
- **Enter / Space:** On browse, opens the file picker. On remove, removes the file; focus moves to the next file's remove button. On Clear all, empties the list; focus goes to browse.

## Accessibility

- Browse is a real <button> that opens a native file input, so picking files works from the keyboard and with screen readers; dragging is an extra.
- Each file still uploading has a progressbar named after it. A polite live region says when a file finishes or fails; the percentages aren't read out.
- Removing a file moves focus to the next file's remove button (or the one before, or browse), so it isn't lost.
- A file dragged over the page outside the zone isn't opened in the tab when it's let go.
- The surfaces, the arm and the progress ink are drawn in aria-hidden layers; the zone and rows hold the real text.

## Reduced motion

The zone tints and swells for a dragged file, but doesn't reach for it or gulp. Files appear in their rows at once, the bar's head doesn't fizz, and the tick appears when a file is done.
