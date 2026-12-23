# Goo Kit (working name)

Components where things that belong together stick together. The goo isn't decoration: it shows how things relate. Groups move as one, targets reach for what you carry, parts fuse into a whole and split apart again.

It grows out of the gooey screens in an earlier project lab. Start with [docs/README.md](docs/README.md).

## Layout

| Folder | What's in it |
|---|---|
| `core/` | Plain JS shared by every component: springs, the goo filter, neck, reach, lifecycle, mount |
| `engines/` | One plain-JS engine per component: geometry and motion |
| `components/` | React 19 shells: refs, props, ARIA, CSS |
| `registry/` | One docs entry and one example per component, and the script that builds `registry.json` and the agent guide from them |
| `skills/` | The agent guide: how an AI coding agent picks, installs and uses the components |
| `theme/` | `tokens.css`: the colour tokens for light and dark |
| `app/` | The site: landing, docs, live demos (Next.js App Router, Tailwind) |
| `playground/` | Plain HTML pages for tuning each primitive, and the rebuilds next to the originals |
| `docs/` | The plan, context and reference for building the library |

## Run it

```bash
npm run dev
```

The site is at `http://localhost:3000`, the overview at `/overview`, and the tuning playground at `/playground` (development only). `npm test` runs the core's tests.

## Adding a component to the docs

1. Write its entry in `registry/entries/<slug>.ts` (props, keyboard, accessibility, reduced motion).
2. Write its demos in `app/docs/_demos/<slug>.tsx`, exporting `Demos` (its page: a `DemoStage` with one scene per way it gets used).
3. In `registry/entries/index.ts`, move it from `PLANNED` to `READY`; in `app/docs/_demos/index.ts`, add its demos.

4. Write a short example in `registry/examples/<slug>.tsx`, the way someone using it would, importing from `@/goo/…`. It's type-checked with everything else.
5. Run `npm run registry`. It finds the component's files by its imports and writes `registry.json` and its page in the agent guide. `npm test` fails if this is forgotten.

The sidebar and the page at `/docs/<slug>` follow from that. The overview shows only a chosen few: to add one, give it a place and a few words in `app/docs/_shell/bento.js`, and its bare demo in `app/docs/_shell/highlights.tsx`.

## Using it from another project

```bash
npx shadcn@latest add bhaskar-stack/goo-kit/slider
```

The files land in `goo/` (or `src/goo/`), with everything the component needs. While the repo is private, sign in with `gh auth login` first. To give a coding agent the guide too:

```bash
npx skills add bhaskar-stack/goo-kit
```

## Licence

Free to use, in personal and commercial work, including products you charge for. You can't sell the components themselves, alone or as part of a kit or template pack that is mostly them. Keep the `LICENSE` file that installs with them.

That's the short version; [LICENSE](LICENSE) (MIT with the Commons Clause) is the one that counts. The photos, the 3D model and the decoder in `public/demos/` belong to their makers and aren't covered by it.

## Naming

See [docs/CONVENTIONS.md](docs/CONVENTIONS.md), which also covers comments and commit messages. "Goo Kit", `goo-kit` and the `gk` prefix are placeholders until the name is chosen.
