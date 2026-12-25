# Working on Dropling

## Run it

```bash
npm install
npm run dev
```

The site is at `http://localhost:3000`, the components at `/overview`, and pages for tuning each primitive at `/playground` (development only). `npm test` runs the tests, and `npm run lint` checks the code.

## Layout

| Folder | What's in it |
|---|---|
| `core/` | Plain JS every component shares: springs, the goo filter, necks, reach, lifecycle, mount |
| `engines/` | One plain JS engine per component: its geometry and motion |
| `components/` | The React shells: refs, props, ARIA, CSS |
| `registry/` | One docs entry and one example per component, and the script that writes `registry.json`, the agent guide and the README's list from them |
| `skills/` | The agent guide: how a coding agent picks, installs and uses the components |
| `theme/` | `tokens.css`: the colours, light and dark |
| `app/` | The site: landing, docs and demos (Next.js App Router, Tailwind) |
| `playground/` | Plain HTML pages for tuning each primitive |

## Add a component

1. Write its entry in `registry/entries/<slug>.ts`: props, keyboard, accessibility, reduced motion.
2. Write its demos in `app/docs/_demos/<slug>.tsx`, exporting `Demos`: a `DemoStage` with one scene for each way it gets used. Add them to `app/docs/_demos/index.ts`.
3. Add the entry to `READY` in `registry/entries/index.ts`.
4. Write a short example in `registry/examples/<slug>.tsx`, as someone using it would, importing from `@/dropling/…`. It's type-checked with everything else.
5. Run `npm run registry`. It finds the component's files by its imports, and `npm test` fails if this is forgotten.

The sidebar and the page at `/docs/<slug>` follow from that. The overview shows only a chosen few: to add one, give it a place and a few words in `app/docs/_shell/bento.js`, and its demo in `app/docs/_shell/highlights.tsx`.

## Conventions

[docs/CONVENTIONS.md](docs/CONVENTIONS.md) covers names, comments, motion, focus and commit messages.
