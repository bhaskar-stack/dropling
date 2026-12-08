# Conventions

How things are named and written in Goo Kit, so the code reads as one hand.

## Naming

One scheme everywhere; nothing named at random.

| What | Convention | Example |
|---|---|---|
| Folders and files | kebab-case (Next.js reserved files keep their names) | `goo-slider.tsx`, `drop-target.js` |
| Component folders | one per component, named like the component | `components/goo-slider/` |
| React components | PascalCase export, kebab-case file | `GooSlider` in `goo-slider.tsx` |
| Engines | camelCase factory named after the component | `gooSlider(el, opts)` in `engines/goo-slider.js` |
| Core functions | camelCase, a verb or the thing it makes | `spring`, `onFrame`, `ensureGooFilter`, `neck` |
| Constants (tuned numbers) | SCREAMING_SNAKE_CASE | `NECK_WIDTH`, `BUD_DELAY_MS` |
| CSS custom properties | `--gk-<category>-<role>[-<variant>]` | `--gk-color-accent`, `--gk-color-accent-text` |
| CSS classes | `gk-<component>`, then `gk-<component>-<part>` | `gk-goo-slider`, `gk-goo-slider-thumb` |
| States | data attributes, not classes | `data-state="dragging"`, `data-disabled` |
| Theme switch | `data-gk-theme` on any element | `data-gk-theme="dark"` |
| Registry items | kebab-case, same as the component folder | `goo-slider` |
| Branches | `<type>/<kebab-case>`; type is feature, fix, chore, refactor or docs | `feature/core-springs` |

Units go at the end of a name when it holds one: `_MS`, `_PX`, as in `MELT_MS`.

"Goo Kit", `goo-kit` and the `gk` prefix are placeholders until the name is chosen. Renaming means replacing those three.

## Writing

- Code comments are plain prose that explain the *feel*, not just the mechanics: what the motion should read as, and why a number is what it is.
- Commit messages have an outcome-style subject line, then a body that says what changed, why, and anything else that matters: deviations from the plan, trade-offs, how it was verified, follow-ups. Pull request descriptions do the same.
