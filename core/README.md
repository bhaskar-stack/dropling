# core

Plain JS, no framework: the pieces every component shares. The numbers are the ones tuned in the original screens (`docs/REFERENCE.md`).

| File | What it gives you |
|---|---|
| `spring.js` | `spring()`, the one frame loop that sleeps when nothing moves (`onFrame`, `animate`, `requestPaint`), reduced motion (`reduced`, `forceReducedMotion`) and the tuned feels in `SPRINGS` |
| `paint.js` | `paintAttr()` sets an attribute only when it has changed. Use it for everything written each frame: Safari redraws the goo for any write, even one that changes nothing |
| `filter.js` | The goo filter: `ensureGooFilter(id, GOO.seats)` puts it on the page once; `gooFilterMarkup` renders it on the server |
| `neck.js` | `neck()` joins two shapes into one group; `fitNecks()` keeps one line per neighbouring pair |
| `reach.js` | `reach()`, the chain a target stretches toward what you carry; `bridge()`, the single neck that snaps; `fadeLife()` |
| `focus-bead.js` | Keyboard focus and hover as a drop of ink hanging below the element, never a ring: it stretches to the next option on a neck, buds in and melts out. `mount()` turns it on for every component |
| `lifecycle.js` | `bud`, `melt`, `pop`, `growIn`, `swallowScale`, `pulse`, with their numbers in `LIFE` |
| `body.js` | A character of goo: `body()` is named circles with position and size springs, joined by beads into limbs and necks; `skeleton()` writes poses as bone angles; `rhythm()` loops between two key poses on a beat; `morph()` flows into another pose, melting on the way; `buds()` puts drops or spikes along an edge |
| `mount.js` | `mount(root, engine, options)` runs an engine through a scope that records what it attaches, so `unmount()` removes it all (safe under React Strict Mode) |
| `index.js` | All of the above |

`npm test` checks the springs, the loop going to sleep, reduced motion, mount's cleanup and the body's poses, loops and morphs. The playground (`/playground` on the dev server) has a tuning page for each primitive.
