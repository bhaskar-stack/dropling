# Goo Kit (working name)

Components where things that belong together stick together. The goo isn't decoration: it shows how things relate. Groups move as one, targets reach for what you carry, parts fuse into a whole and split apart again.

It grows out of the gooey screens in an earlier project lab. Start with [docs/README.md](docs/README.md).

## Layout

| Folder | What's in it |
|---|---|
| `core/` | Plain JS shared by every component: springs, the goo filter, neck, reach, lifecycle, mount |
| `engines/` | One plain-JS engine per component: geometry and motion |
| `components/` | React 19 shells: refs, props, ARIA, CSS |
| `registry/` | shadcn registry items, built into `public/r/` |
| `theme/` | `tokens.css`: the colour tokens for light and dark |
| `app/` | The site: landing, docs, live demos (Next.js App Router, Tailwind) |
| `playground/` | Plain HTML pages for tuning each primitive, and the rebuilds next to the originals |
| `docs/` | The plan, context and reference for building the library |

## Run it

```bash
npm run dev
```

The site is at `http://localhost:3000`, and the tuning playground at `/playground` (development only). `npm test` runs the core's tests.

## Naming

One naming scheme runs through everything. "Goo Kit", `goo-kit` and the `gk` prefix are placeholders until the name is chosen.
