# Context: where the goo kit comes from

Read this first in a fresh chat. It holds what the last chat knew, so nothing has to be rediscovered.

## Who and how

- **Bhaskar** is a product designer who builds micro-interaction studies and posts them on X as short clips. They also use the clips in their portfolio.
- The studies live in the **AI-masti** repo (`github.com/bhaskar-stack/AI-masti`), on the branch `feature/mobile-experiments`.
  - Each study is one self-contained HTML file in `interactions/`: vanilla JS, SVG, CSS, no framework.
  - The gallery is served locally by the "gallery" launch config on port 8779.
- **Video pipeline**, in `tools/`:
  - Playwright recorders step the page clock frame by frame (`page.clock`) and pipe the frames to ffmpeg. The outputs are 4K masters plus 1200×1350 copies for X.
  - `tools/alpha-capture.mjs` and `tools/alpha-encode.sh` make transparent WebM VP9 and HEVC `.mov` takes for the portfolio.
  - A new library can reuse all of this for its launch clips.

## Standing rules (carry them over)

- **Commit and push only when Bhaskar says so** ("push it"). Don't commit on your own.
- Commit as `git -c user.name=Bhaskar -c user.email=<Bhaskar's commit email> commit`. Ask if you don't have it.
- Never commit `interactions/cards in wallet.svg`.
- Name branches `<type>/<kebab-case>`, where type is one of feature, fix, chore, refactor or docs.
- Use few tokens, but never at the cost of quality. Read only what you need, batch edits, verify with targeted checks and at most one or two screenshots.
- **House style:**
  - Code comments are plain prose that explain the *feel*, not just the mechanics: "the bubble trails the thumb a little", "a let-go bubble pinches off first".
  - Commit messages describe outcomes: "Window Seat: the gooey reach back to full orange for contrast".
  - Keep both.

## What already exists: the goo work

The goo appears in six screens. Each inlines its own filter and springs. Nothing is shared yet.

| Screen (file in `interactions/`) | Added | What the goo does there |
|---|---|---|
| `tip-slider.html` | Nov 22 | The amount grows up out of the thumb on a gooey neck, trailing it a little. The common tips are magnetic stops, with a squash as you land on one. On release, the neck pinches off and the bubble floats away to the total. |
| `scrub-slider.html` | Nov 22 | The same bubble shows the time on a video timeline split into chapters. It pulls you onto a chapter's start and widens to show the chapter's name. |
| `window-seat.html` | Nov 23 | The group's seats are joined by a 2–4px neck. You drag the group and the seats trail like a caterpillar. The landing seats turn orange and stretch a gooey arm toward yours. On release, the orange is swallowed and the group splits back into seats with a pop. A new seat buds out of its neighbour, and a removed one melts back in. |
| `table-for-n.html` | Nov 25 | Square tables slide out of the end and fuse into one long table as the guest count grows. |
| `best-seat.html` (Sightline) | Nov 26 | Your group is one blob. The seats you're over reach up for it, in a neck that stretches into a bridge as they near and snaps as you pull away. |
| `tip-the-rider.html` | Nov 26 | Tip Slider's blob (thumb, neck and bubble) inside a real checkout. |

`tip-slider.html` already has a reusable `gooSlider(el, opts)` function. `REFERENCE.md` gives the code and the tuned numbers from all six.

## What we're building, and what we're not

- **Not "a goo kit".** Goo as a texture on a single control, like a value that rises as a drop or a liquid fill, is easy to make and easy to copy. Our goo **does a job: it shows how things relate.** Things that belong together stick together; a target reaches for what's coming; parts fuse into a whole and split apart again. `PLAN.md` builds on that.
- **How it ships:** copy-in source through the shadcn registry. Thin React shells sit on plain-JS engines, and one cleanup pattern (`mount`) lets the engines survive React Strict Mode.
- **How it launches:** X clips first, one per component. Then a site with live demos, the install command and an email list.
