# Tag Input

Type and press Enter to turn text into tags; Backspace takes the last one back.

```bash
npx shadcn@latest add https://dropling.live/r/tag-input.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { TagInput } from "@/dropling/components/tag-input/tag-input";

export function Skills() {
  const [tags, setTags] = useState(["Prototyping"]);
  return <TagInput aria-label="Skills" placeholder="Add a skill" max={5} value={tags} onValueChange={setTags} />;
}
```

## When to use

- Free-form lists people type: recipients, skills, labels, keywords.
- When the items should read as separate things while staying in one field.

**Not for:** Picking from a fixed set: use Checkbox List or a multi-select.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `value` | `string[]` | – | Controlled value: the tags, in order. Pair it with onValueChange. |
| `defaultValue` | `string[]` | `[]` | Starting tags when uncontrolled. |
| `onValueChange` | `(value: string[]) => void` | – | Every change: added, removed or taken back to edit. |
| `normalize` | `(tag: string) => string \| null` | – | Tidy a tag before it's added (lower case, a # in front), or return null to refuse it. |
| `max` | `number` | – | The most tags it takes; past it the field stops taking new ones. |
| `placeholder` | `string` | – | A hint in the empty field, shown until the first tag. |
| `disabled` | `boolean` | `false` | Turns the field and the tags' buttons off. |
| `name` | `string` | – | Submits each tag under this name with a form. |
| `aria-label / aria-labelledby` | `string` | – | Names the field. A <label> pointing at its id works too. |

## Keyboard

- **Enter / ,:** Turn the text into a tag. A comma-separated paste becomes several.
- **Backspace:** In an empty field, take the last tag back into the text to edit it.
- **Tab:** Move through each tag's remove button, then on past the field.

## Accessibility

- The tags are a list, each with a labelled remove button ("Remove Figma").
- Adding and removing are announced ("Added Figma"), in a polite live region.
- The field says how it works in its description: Enter or comma to add, Backspace to edit the last tag.
- A tag that's there already isn't added twice; it pops so sighted people find it, and nothing changes for anyone else.
- The ink is aria-hidden; the tags are the list's text.

## Reduced motion

Tags appear and go at once, a pasted list all together, and nothing glides when the rows reflow.
