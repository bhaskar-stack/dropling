# Goo Kit: start here

A component library where things that belong together stick together. It grows out of the gooey screens in AI-masti (Tip Slider, Scrub Slider, Window Seat, Table for N, Best Seat, Tip the Rider).

| File | What's in it |
|---|---|
| [CONTEXT.md](CONTEXT.md) | Who, the standing rules, the screens the goo comes from, what we're building and what we're not |
| [PLAN.md](PLAN.md) | The thesis (goo as the language for relationships), design principles, architecture, phases, the v0.1 component set, risks |
| [REFERENCE.md](REFERENCE.md) | The primitives as code, with our tuned numbers: filter, springs, neck, reach, bridge and snap, bud, melt, pop, swallow, fuse, value bubble, gotchas |

The source screens live in the AI-masti repo (`/Users/bhaskar/Desktop/code/AI-masti`), on the branch `feature/mobile-experiments`, in `interactions/`. Run them with the gallery server (port 8779) to see the feel you're matching.

## Kickoff prompt for a fresh chat

Paste this as the first message (adjust the path if the repo lives elsewhere):

> We're starting a new component library that grows out of the gooey interactions in my AI-masti repo. Read `docs/README.md`, `CONTEXT.md`, `PLAN.md` and `REFERENCE.md` (in `/Users/bhaskar/Desktop/code/goo-project`) before anything else. Follow the standing rules in CONTEXT.md: in particular, don't commit or push until I say so.
>
> Phase 0 is done apart from the name: the accent is rose `#CC385A`, the repo is set up, and the name stays the placeholder Goo Kit for now. Move to Phase 1: extract the core primitives from REFERENCE.md and build a tuning playground. The first done-check is rebuilding Tip Slider and Window Seat's group on the new core, side by side with the originals.
>
> Before you start, tell me in a few lines what you understood, and ask anything that's genuinely mine to decide.
