# Conventions

How things are named and written in Dropling, so the code reads as one hand.

## Naming

One scheme everywhere; nothing named at random.

| What | Convention | Example |
|---|---|---|
| Folders and files | kebab-case (Next.js reserved files keep their names) | `slider.tsx`, `drop-target.js` |
| Component folders | one per component, named like the component | `components/slider/` |
| React components | PascalCase export, kebab-case file | `Slider` in `slider.tsx` |
| Engines | camelCase factory named after the component | `slider(el, opts)` in `engines/slider.js` |
| Core functions | camelCase, a verb or the thing it makes | `spring`, `onFrame`, `ensureGooFilter`, `neck` |
| Constants (tuned numbers) | SCREAMING_SNAKE_CASE | `NECK_WIDTH`, `BUD_DELAY_MS` |
| CSS custom properties | `--dl-<category>-<role>[-<variant>]` | `--dl-color-accent`, `--dl-color-accent-text` |
| CSS classes | `dl-<component>`, then `dl-<component>-<part>` | `dl-slider`, `dl-slider-thumb` |
| States | data attributes, not classes | `data-state="dragging"`, `data-disabled` |
| Theme switch | `data-dl-theme` on any element | `data-dl-theme="dark"` |
| Registry items | kebab-case, same as the component folder | `slider` |
| Branches | `<type>/<kebab-case>`; type is feature, fix, chore, refactor or docs | `feature/core-springs` |

Units go at the end of a name when it holds one: `_MS`, `_PX`, as in `MELT_MS`.

The library is **Dropling**, a little drop, as a duckling is a little duck. `dl` is its prefix in classes, tokens and data attributes, and `dropling/` is the folder people get. In a sentence it is always "Dropling", never "droplings" for the characters.

## Focus

- No ring, outline or glow round a focused or selected component. Keyboard focus, and the option under the pointer, is shown by the focus bead (`core/focus-bead.js`), which every mounted component gets from `mount()`; a component may add a tint or colour change on top. To show focus some other way, set `--dl-focus-bead: none` on the element; to keep the bead for the keyboard alone, set `--dl-hover-bead: none` on any part of a page; rows in a column set `--dl-focus-bead-place: side`, so the drop sits at the end of the row nearer the pointer.

## Surfaces

- Flat: no drop shadows or elevation. (One exception, on the site and not in the kit: the landing page's main button, which stands a little off the page.) A surface is told apart by its fill, or by a 1px hairline edge where the fill alone isn't enough. A text field's edge may turn the accent while it has focus.
- Corner radii are 16px at most; pick the smallest that reads (12px for a tile, 16px for a card or a tray), and a thing nested inside another runs parallel to it (the outer radius less the gap). Round things that are round by nature, such as dots, knobs, avatars, radios and goo drops, stay circles.
- Fields and buttons share one outline, the goo's: corners that ease in from the straight (`--dl-radius-field` or `--dl-radius-small`, with `corner-shape: var(--dl-corner)`), and round a field a soft edge line (`--dl-color-edge-soft`, as two small `drop-shadow`s). A field, and the button that goes with it, is 44px tall with 15px text; a smaller button is 36px with 14px. A goo field is drawn 2px inside its box, so its edge line lands where a plain field's does.
- In demos, a plain field is `.text-field`, a button `.cta` (`data-small`, `data-quiet`; `app/controls.css`), and a labelled field `Field` (`app/docs/_shell/form.tsx`). Never style one by hand.
- Demo scenes that sit in a card use `DemoFrame` (`app/docs/_shell/demo-frame.tsx`): a heading with a short status across from it in mono caps, over one inner panel, the layout Drop Target's list uses. Bare components (a hero, a single control) stay unframed.
- One shape family per component: never a circle beside or inside a rounded rectangle. A button in a field, a tag or a chip in its box, a day in a calendar, a drop in a tray: each is a rounded rect, its corners the container's less the gap. Whole families that are round (a switch's track and knob, a slider, pagination dots, a dial) stay round. A goo shape that buds or melts is a drop only while it's too small for its corners.

## Accessibility (WCAG 2.2 AA)

Every component meets WCAG 2.2 AA, the ones built and the ones to come. Before a component goes READY, check these:

- Contrast: text at least 4.5:1 against what's behind it (3:1 at 24px, or 18.66px bold); anything needed to see a control or its state (an edge, a track, a checked box, the focus bead) at least 3:1. Check light and dark. Disabled controls are exempt.
- Target size: anything you can click or tap is at least 24×24px, or has 24px clear round it.
- Dragging (2.5.7): whatever can be dragged can also be done with single clicks or taps, with no path to follow: click to pick up, click where it goes. Pressing and holding counts; a gesture with a path doesn't.
- Keyboard: everything works from the keyboard, focus is visible (the focus bead) and never hidden behind something the component itself shows, and there's no trap.
- Names and roles: every control has a name, a role and its state, the way a native element would; moves and changes that only show in motion are announced in a live region.
- Hover content (1.4.13): what opens on hover can be dismissed with Escape without moving the pointer or focus, can itself be hovered, and stays until you leave or dismiss it.
- Motion: everything follows prefers-reduced-motion; nothing moves by itself for more than five seconds unless it can be paused.
- Authentication (3.3.8): codes and passwords can be pasted, and a password can be shown.

## Writing

- Code comments are plain prose that explain the *feel*, not just the mechanics: what the motion should read as, and why a number is what it is.
- Commit messages have an outcome-style subject line, then a body that says what changed, why, and anything else that matters: deviations from the plan, trade-offs, how it was verified, follow-ups. Pull request descriptions do the same.
