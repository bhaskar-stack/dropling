# Search Field

A search field whose clear button appears only once there's text to clear.

```bash
npx shadcn@latest add https://dropling.live/r/search-field.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { SearchField } from "@/dropling/components/search-field/search-field";

const PLACES = ["Lisbon", "Porto", "Faro"];

export function PlaceSearch() {
  const [query, setQuery] = useState("");
  return (
    <>
      <SearchField aria-label="Search places" aria-controls="places" value={query} onValueChange={setQuery} />
      <ul id="places">{PLACES.filter((p) => p.toLowerCase().includes(query.toLowerCase())).map((p) => <li key={p}>{p}</li>)}</ul>
    </>
  );
}
```

## When to use

- Search boxes and list filters.
- Anywhere people often clear and start again.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `value` | `string` | – | Controlled value. Pair it with onValueChange. |
| `defaultValue` | `string` | `""` | Starting value when uncontrolled. |
| `onValueChange` | `(value: string) => void` | – | Every change: each keystroke, and "" when it's cleared. |
| `onSubmit` | `(value: string) => void` | – | Enter pressed, with the current text. |
| `placeholder` | `string` | `"Search"` | Shown while it's empty. |
| `clearLabel` | `string` | `"Clear search"` | The clear button's accessible name. |
| `disabled` | `boolean` | `false` | Can't be typed in or focused. |
| `name` | `string` | – | Submits the text with a form. |
| `id` | `string` | – | On the input, for a <label htmlFor> elsewhere. |
| `aria-label / aria-labelledby` | `string` | – | Names the field. A visible label is best; aria-label when the placeholder says it all. |
| `aria-controls` | `string` | – | Points at the results it filters. |

## Keyboard

- **Type:** Search. The clear button comes out with the first character.
- **Escape:** Clear the text (it's swallowed into the button). Empty, Escape does nothing here.
- **Enter:** Calls onSubmit with the text.

## Accessibility

- It's a native <input type="search">, so its role is searchbox and it works with autofill, IME and spellcheck settings as usual.
- The clear button is a real <button> named "Clear search" (or clearLabel). It's out of the tab order, as Escape clears from the keyboard, and it's disabled while the field is empty.
- Clearing keeps focus in the field. The browser's own clear button is hidden, so there's one way to clear and it always swallows.
- Put it in a <search> element or a form with role="search", and point aria-controls at the results it filters; announce the result count with a live region.
- The surfaces and the swallowed text are drawn in aria-hidden layers; the input holds the real text.

## Reduced motion

The clear button appears and goes at once, with no bud, neck or gulp, and cleared text simply goes.
