# Side Nav

A sidebar whose marker travels to the page you open, so you see which one you left.

```bash
npx dropling add side-nav
```

## Example

```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SideNav } from "@/dropling/components/side-nav/side-nav";

export function Sidebar() {
  return (
    <SideNav
      aria-label="Studio"
      link={Link}
      current={usePathname()}
      groups={[
        { items: [{ href: "/", label: "Today" }, { href: "/classes", label: "Classes", meta: 3 }] },
        { title: "Shop", items: [{ href: "/orders", label: "Orders" }, { href: "/gift-cards", label: "Gift cards", badge: "Soon", disabled: true }] },
      ]}
    />
  );
}
```

## When to use

- The sidebar of an app, a dashboard or a set of docs.
- A list of messages beside the one that’s open.

**Not for:** Switching panels inside one page: use Tabs.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `groups` | `{ title?: string; items: { href: string; label: ReactNode; icon?: ReactNode; badge?: ReactNode; meta?: ReactNode; detail?: ReactNode; preview?: ReactNode; disabled?: boolean }[] }[]` | – | The links, in order. A badge is a short word in a tag, like “New”; meta is a count or a time at the end of the row. A detail and a preview turn the row into a message: the icon becomes a picture or initials, and the preview stops at two lines. A disabled item is listed but can’t be opened. |
| `current` | `string` | – | The href of the page you’re on. |
| `rail` | `boolean` | `true` | The dots and the line down the side. Turn it off for rows with icons, or a list of messages: the wash moves on its own. |
| `link` | `ElementType` | `"a"` | What each link is drawn with: your router’s Link. It’s given href, and should pass the rest on to its <a>. |
| `onNavigate` | `(href: string, event: MouseEvent) => void` | – | As a link is followed, to close a mobile menu, say. Call event.preventDefault() to go there yourself. A click that opens a new tab doesn’t count. |
| `aria-label / aria-labelledby` | `string` | – | Names the navigation, to tell it from the others on the page. |

## Keyboard

- **Tab:** Move through the links, skipping ones that can’t be opened.
- **Enter:** Go to the page.

## Accessibility

- A <nav> of real links, so they open in a new tab, can be copied, and are listed with the page’s other links.
- The page you’re on has aria-current="page", and a wash and darker text as well as the drop, so it never rests on colour alone.
- Each group is a list named by its title. An item that can’t be opened is still read out, as unavailable.
- The rail, the drop and the wash are hidden from screen readers.

## Reduced motion

The drop and the wash are simply on the new page, with no stretch or neck.
