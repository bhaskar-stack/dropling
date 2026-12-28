# Theme Switcher

Light, dark or the system's, each shown as a small page: the new theme spreads out of the one you pick.

```bash
npx shadcn@latest add https://dropling.live/r/theme-switcher.json
```

## Example

```tsx
"use client";

import { ThemeSwitcher } from "@/dropling/components/theme-switcher/theme-switcher";

export function Appearance() {
  return (
    <section>
      <h2 id="appearance">Appearance</h2>
      <ThemeSwitcher aria-labelledby="appearance" />
    </section>
  );
}
```

## When to use

- The appearance setting of an app or a site, where there's room to show each theme.
- A header or an account menu, with the icons alone.

**Not for:** A setting that doesn't change the whole page: use Segmented Control.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `look` | `"cards" \| "icons"` | `"cards"` | Cards with a small page in each theme, or a pill of icons for a header. |
| `reveal` | `"ripple" \| "drop" \| "none"` | `"ripple"` | How the new theme arrives: soft light that bends the page as it passes, a drop of goo with a clean edge, or straight away. |
| `sound` | `boolean \| number` | `false` | Let it be heard, made from code: true, or how loud from 0 to 1. The ripple is a warm chord that swells and fades, and the drop is one wet plop. Both rise into a light theme and sink into a dark one. |
| `themes` | `("light" \| "dark" \| "system")[]` | `["light", "dark", "system"]` | Which to offer, in order. |
| `labels` | `{ light?: string; dark?: string; system?: string }` | – | What each is called, for another language. |
| `value` | `"light" \| "dark" \| "system"` | – | Controlled value. Without it, the pick is saved and set as data-dl-theme on <html>, which the tokens follow. |
| `onValueChange` | `(theme: Theme) => void` | – | Every new pick. When you control it, change your page's theme in here, there and then, so the reveal has it to show. |
| `storageKey` | `string` | `"dl-theme"` | Where the pick is saved in localStorage. |
| `--dl-theme-switcher-light-bg, -light-fg, -dark-bg, -dark-fg` | `CSS colours` | `the kit's` | Your page's background and text in each theme, for the small pages, if you've changed them. |
| `aria-label / aria-labelledby` | `string` | `"Theme"` | Names the group. |
| `themeScript(storageKey?, first?)` | `() => string` | – | Also exported from the engine: a line of script for your <head> that sets the saved theme before the first paint. first is the theme with nothing picked. |
| `useTheme({ reveal, sound, storageKey })` | `[theme, pick]` | – | For a control of your own, like a menu: pick(theme, element) spreads the new theme out of that element. |

## Keyboard

- **Tab:** Move focus to the picked theme, or past the group. The group is one stop.
- **← → ↑ ↓:** Pick the next or previous theme. Wraps at the ends.
- **Home / End:** Pick the first or last theme.

## Accessibility

- It's a radio group: role="radiogroup" with a <button role="radio"> per theme and aria-checked on the picked one. The icons have names of their own.
- The small pages are pictures, hidden from screen readers; the name under each says what it is.
- The page stays the live page while the new theme spreads, so focus stays where it was.
- Sound is off unless you turn it on, and only ever goes with a change you can see. Give people a way to turn it off.
- Keyboard focus (only :focus-visible) is the kit's focus bead, never a ring.

## Reduced motion

The theme changes at once: nothing spreads, the page doesn't bend, and there's no sound. The same happens in a browser without view transitions.
