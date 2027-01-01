<p align="center">
  <a href="https://dropling.live"><img src="app/opengraph-image.png" width="800" alt="Dropling. Make it obvious what goes with what. A glossy black drop hangs over smooth white liquid that has risen to meet it, with rings spreading out around it."></a>
</p>

# Dropling

React components that show people where they are, what they picked and where it went.

They're made of goo, and the goo says something: days picked together join into one band, a menu grows out of its button, and what you delete drops into the bin in front of you. Try them all at [dropling.live](https://dropling.live).

## Add one to your project

You need React 19. You get the code, not a package: the command copies the source into your project, and it's yours to change. It doesn't need Tailwind.

**1. Add a component.** It lands in one `dropling/` folder, with everything it uses.

```bash
npx dropling add slider
```

That runs shadcn for you. To run it yourself: `npx shadcn@latest add https://dropling.live/r/slider.json`.

**2. Bring in the colours, once,** where your app starts: `app/layout.tsx` in Next.js, `src/main.tsx` in Vite.

```tsx
import "@/dropling/theme/tokens.css";
```

**3. Use it.**

```tsx
"use client";

import { useState } from "react";
import { Slider } from "@/dropling/components/slider/slider";

export function Tip() {
  const [tip, setTip] = useState(15);
  return (
    <Slider
      aria-label="Tip"
      max={30}
      value={tip}
      onValueChange={setTip}
      formatValue={(v) => `${v}%`}
    />
  );
}
```

Next.js needs nothing else. Anywhere else, set up an `@/` import alias and, with TypeScript, `"allowJs": true`.

## What's in it

<!-- components: written by `npm run registry` -->
| Kind | Components |
|---|---|
| Inputs | [Checkbox List](skills/dropling/components/checkbox-list.md), [Colour Swatches](skills/dropling/components/colour-swatches.md), [Composer](skills/dropling/components/composer.md), [Date Picker](skills/dropling/components/date-picker.md), [Dial](skills/dropling/components/dial.md), [File Upload](skills/dropling/components/file-upload.md), [Like Button](skills/dropling/components/like-button.md), [OTP Input](skills/dropling/components/otp-input.md), [Password Field](skills/dropling/components/password-field.md), [Range Slider](skills/dropling/components/range-slider.md), [Rating](skills/dropling/components/rating.md), [Reaction Picker](skills/dropling/components/reaction-picker.md), [Search Field](skills/dropling/components/search-field.md), [Select](skills/dropling/components/select.md), [Slider](skills/dropling/components/slider.md), [Stepper](skills/dropling/components/stepper.md), [Swipe to Confirm](skills/dropling/components/swipe-to-confirm.md), [Switch](skills/dropling/components/switch.md), [Tag Input](skills/dropling/components/tag-input.md) |
| Selection | [Chip Group](skills/dropling/components/chip-group.md), [Group Select](skills/dropling/components/group-select.md), [Radio Group](skills/dropling/components/radio-group.md), [Range Calendar](skills/dropling/components/range-calendar.md), [Segmented Control](skills/dropling/components/segmented-control.md), [Tabs](skills/dropling/components/tabs.md), [Theme Switcher](skills/dropling/components/theme-switcher.md), [Toggle Group](skills/dropling/components/toggle-group.md) |
| Drag and drop | [Add to Cart](skills/dropling/components/add-to-cart.md), [Drop Target](skills/dropling/components/drop-target.md), [Sortable List](skills/dropling/components/sortable-list.md) |
| Navigation | [Pagination Dots](skills/dropling/components/pagination-dots.md), [Progress Steps](skills/dropling/components/progress-steps.md), [Pull to Refresh](skills/dropling/components/pull-to-refresh.md), [Side Nav](skills/dropling/components/side-nav.md) |
| Feedback and overlays | [Action Button](skills/dropling/components/action-button.md), [Avatar Group](skills/dropling/components/avatar-group.md), [Badge](skills/dropling/components/badge.md), [Delete Items](skills/dropling/components/delete-items.md), [Expandable Card](skills/dropling/components/expandable-card.md), [Photo Viewer](skills/dropling/components/photo-viewer.md), [Popover](skills/dropling/components/popover.md), [Toast Stack](skills/dropling/components/toast-stack.md) |
| Orbs | [Orb](skills/dropling/components/orb.md), in 10 looks |
| Characters | [Blob](skills/dropling/components/blob.md), [Mascot](skills/dropling/components/mascot.md), [Persona](skills/dropling/components/persona.md) |
<!-- /components -->

All of them work in light and dark and from the keyboard, keep still for people who prefer reduced motion, and have the names and roles a screen reader needs.

## Make it yours

Light and dark follow the system. Set `data-dl-theme="light"` or `"dark"` on any element to keep one. To use your own colour, set `--dl-color-accent` on `:root, [data-dl-theme]` after the import, and `--dl-color-accent-contrast` for the text that sits on it. Beyond that, change the files.

## For coding agents

A guide for Claude Code, Cursor and others: which component fits, how to install it, and an example of each.

```bash
npx skills add bhaskar-stack/dropling
```

## Licence

Free to use, in personal and commercial work, including products you charge for. You can't sell the components themselves, alone or as part of a kit or template pack that is mostly them. Keep the `LICENSE` file that installs with them.

That's the short version; [LICENSE](LICENSE) (MIT with the Commons Clause) is the one that counts. The photos and the decoder in `public/demos/` belong to their makers and aren't covered by it.

To run the site or work on a component, see [CONTRIBUTING.md](CONTRIBUTING.md).
