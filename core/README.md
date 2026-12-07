# core

Plain JS, no framework: the pieces every component shares. The numbers are the ones tuned in the original screens (`docs/REFERENCE.md`).

| File | What it gives you |
|---|---|
| `spring.js` | `spring()`, the one frame loop that sleeps when nothing moves (`onFrame`, `animate`, `requestPaint`), reduced motion (`reduced`, `forceReducedMotion`) and the tuned feels in `SPRINGS` |
| `filter.js` | The goo filter: `ensureGooFilter(id, GOO.seats)` puts it on the page once; `gooFilterMarkup` renders it on the server |
| `neck.js` | `neck()` joins two shapes into one group; `fitNecks()` keeps one line per neighbouring pair |
| `reach.js` | `reach()`, the chain a target stretches toward what you carry; `bridge()`, the single neck that snaps; `fadeLife()` |
| `lifecycle.js` | `bud`, `melt`, `pop`, `growIn`, `swallowScale`, `pulse`, with their numbers in `LIFE` |
| `mount.js` | `mount(root, engine, options)` runs an engine through a scope that records what it attaches, so `unmount()` removes it all (safe under React Strict Mode) |
| `index.js` | All of the above |

`npm test` checks the springs, the loop going to sleep, reduced motion and mount's cleanup. The playground (`/playground` on the dev server) has a tuning page for each primitive.
