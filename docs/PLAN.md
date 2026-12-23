# Plan: a component library where things that belong together stick together

Working name **Goo Kit** (a placeholder; see Phase 0). Read `CONTEXT.md` first for the background and the standing rules.

## The thesis

Goo isn't the decoration here. It is **the language for relationships** in an interface:

| Relationship | What the goo does | Where we've already done it |
|---|---|---|
| **Belonging:** these items are one group | They're joined by a thin neck and move as one, trailing each other | Window Seat |
| **Attraction:** this is where it will land | The target reaches out for what you're carrying, and the reach grows as you near | Window Seat, Best Seat |
| **Commitment:** it's done, it's in | The target swallows the item, then everything splits back with a pop | Window Seat |
| **Growth:** more of the same | A new unit buds out of the last one and fuses into the whole | Table for N, Window Seat |
| **Removal:** less | The unit melts back into its neighbour before it goes | Window Seat |
| **Origin:** where a value comes from | The readout grows out of the control on a neck, then pinches off when it's sent somewhere | Tip Slider, Scrub Slider |
| **Letting go:** no longer together | The neck stretches into a bridge, thins and snaps | Best Seat |

**Pitch line (draft):** *Components where things that belong together stick together.*

**Where the goo earns its place (`CONTEXT.md`):** goo as a texture on a single control is common. Ours describes groups, targets and change. So build components where that is the point: grouping, selection, drag and drop, ranges, counts and stacks. Avoid ones where goo would just be a skin.

## Design principles (rules for every component)

1. **The goo always means something.** If removing it loses no information, it doesn't belong.
2. **One ink per goo layer.** The blur blends colours together, so colours that must stay apart go in separate layers. When two layers meet, recolour one (as Window Seat turns your seats plain while you carry them, so the orange reach meets them).
3. **Text never goes inside the filter.** Labels sit on top in a normal layer and follow the shapes (as `.you-l` and `.gs-label` do now).
4. **The goo layer is visual only:** `aria-hidden`, `pointer-events: none`. Real elements carry the semantics and the hit areas.
5. **Every animation runs on springs**, in one shared loop that sleeps once everything settles.
6. **Reduced motion:** springs jump straight to their targets; no wobble, no squash, no reach. The meaning has to survive as plain state (colour, position).
7. **The first paint is right before JS runs.** Set CSS variables server-side (a `--p` for a slider's position, say), so nothing jumps on hydration.
8. **Keep the filter cheap.** Use a small blur, a filter region sized to the moving parts, and as few filtered nodes as possible. Test on Safari and on a mid-range Android phone.
9. **Light and dark** come from tokens. The goo ink follows the theme; no hard-coded colours.
10. **Keyboard first-class.** Everything the pointer can do, keys can do, and the goo shows it too (Tip Slider raises its bubble while the arrow keys are held).

## Architecture

```
core/           plain JS, no framework: what every component shares
  spring.js     spring(init, {stiffness, damping, mass}), one frame loop, onFrame(fn), reduced()
  filter.js     ensureGooFilter(id, {blur, alpha, bias, crisp}) → url(#id); an SVG defs sheet injected once
  neck.js       neck(line, a, b, width): the stroke between two centres, which the filter rounds off
  reach.js      reach(circles, from, to, {life, near, radius, t, seed}): a tapering chain of blobs
  lifecycle.js  bud / melt / pop / swallow helpers built on the springs
  mount.js      run an engine and undo everything it attached
engines/        one per component, plain JS: geometry and motion
components/     React 19 shells: refs, props, ARIA, CSS (component-prefixed classes)
registry/       docs entries, examples, and the script that builds registry.json and the agent guide
skills/         the agent guide
site/           landing, docs, live demos (Next.js App Router)
```

- Engines stay framework-free, so the same engine can serve a vanilla build, React and later Vue or Svelte.
- Distribute through the **shadcn registry**: copy-in source, no package to maintain. It's the standard now.
- **Recommended: a new repo** for the library, keeping AI-masti as the lab. Copy the recorders across (`tools/video*.mjs`, `alpha-capture.mjs`, `alpha-encode.sh`) for the launch clips.

## Phases

### Phase 0: decisions (one session)
- [ ] **Name.** *(Deferred: "Goo Kit" stays the placeholder. Shortlist from the Dec 7 check: Cohesion UI, which was free everywhere, then Cohesion Kit and Clasp UI.)* Check the domain, npm, GitHub and X handles. Keep clear of anything that implies a goo kit for its own sake. Directions: *Cohere*, *Tether*, *Kin*, *Bond*, *Meld*, *Gather*. Bhaskar decides.
- [x] **New repo** (`feature/…` branches) and the stack: Next.js App Router, React 19, TypeScript for the shells, plain JS for core and engines, Tailwind only on the site.
- [x] **The look:** one accent plus ink tokens. The signature accent is Best Seat's rose `#CC385A` (`theme/tokens.css`).

### Phase 1: the core (one or two sessions)
- [x] Extract `spring`, `filter`, `neck`, `reach` and the lifecycle helpers from the reference code (`REFERENCE.md`) into `core/`, tidied but with the same numbers.
- [x] Write `mount.js`: engines must survive Strict Mode double mounting with no leaked listeners.
- [x] Build a plain HTML playground page per primitive, with sliders for the numbers, to tune feel before any React.
- **Done when:** Tip Slider and Window Seat's group can be rebuilt on `core/` and look identical side by side with the originals.
- **Done (Dec 7).** Both rebuilds were run frame by frame against the originals on a hand-stepped clock. Tip Slider matches on every sampled frame. Window Seat's group matches on every settled, swallow, pop, bud and melt frame. The only difference is while the reach is moving: the original runs its landing seats in a separate animation-frame loop that sometimes reads the seats a frame late, while core runs the reach in the same loop, after the springs. See `/playground/compare.html`.

### Phase 2: the components

Each one needs: an engine, a React shell, light and dark, keyboard and ARIA, reduced motion, a docs entry, a live demo and an X clip.

A component makes the list only if its goo shows a relationship. Button, Input, Textarea and Dialog are left out on purpose: goo there would only be decoration. Select is in because its menu grows out of the trigger and the choice is drawn back into it; a select without that would stay out. The docs sidebar files components by kind (how people look for one); each card and page names its relationship (the idea behind the kit). The list lives in `registry/entries/index.ts`.

| Kind | Component | Relationship | What the goo does |
|---|---|---|---|
| Inputs | **Slider** (done) | Origin | The value grows out of the thumb, with magnetic stops and a squash on landing; optionally it detaches and floats to where it's used. From Tip Slider, Scrub Slider. |
| | **Switch** (built, in review) | Letting go | The knob stretches across, pinches off one side and lands on the other. |
| | **Range Slider** (built, in review) | Belonging, Letting go | Two thumbs join on a neck when they're close, and snap apart when pulled. |
| | **Stepper** (built, in review) | Growth, Removal | Each unit buds out of the last and fuses in; minus melts one back. From Table for N. |
| | **OTP Input** (built, in review) | Growth, Commitment | The caret is a bead on the last digit that swells into the next; while a code is checked the cells reach for each other without touching; it zips into one pill once it's accepted; a wrong one drips into a line under the row and clears. A PIN's digits melt into dots. |
| | **Rating** (built, in review) | Growth | One star travels to the score, filling the stars it passes. |
| | **Swipe to Confirm** (built, in review) | Commitment | Carry the thumb to the end and the end swallows it. |
| | **Select** (built, in review) | Origin, Commitment | The menu drips out of the trigger on a neck and its options bud in; one blob of ink follows the pointer down the list; the pick is drawn back up into the trigger and the menu melts away. Popover reuses its engine. |
| | **Search Field** (built, in review) | Removal, Origin | A clear button buds out of the field's end as you type; press it and the text is swallowed into it, then it melts back into the field. |
| | **File Upload** (built, in review) | Attraction, Commitment, Growth | The drop zone reaches for a file dragged over the page and swallows it on drop; the file buds into the list below and its progress fills and fuses. Built on `reach.js`; Drop Target follows from it. |
| | **Checkbox List** (built, in review) | Belonging | Ticked neighbours fuse their boxes into one ribbon down the side; select all ripples down; unticking one pinches the ribbon in two. Shares its engine with Toggle Group. |
| | **Password Field** (built, in review) | Growth, Removal | Strength segments bud and fuse into one bar as the password gets stronger, and melt back as it weakens. |
| | **Tag Input** (built, in review) | Growth, Removal | Press Enter and the tag buds out of the text; Backspace on an empty field melts the last tag back into it. Chip Group's goo, in a field. |
| | **Colour Swatches** (built, in review) | Origin | The picked colour pours out of its swatch into what it colours (a T-shirt, a card) and floods it from where it lands. |
| | **Dial** (built, in review) | Letting go | The marker clings to its stop as the dial turns, stretching out of it along the groove; past halfway it lets go and snaps to the next with a squash. A tap or a key sends it round the groove on a neck. For an amount, the groove fills up to the marker in the same goo. A knob on the face turns with the marker. A full ring winds like a timer's knob (straining past its last stop), runs itself back down once let go (position) and lands with a bounce; a ghost bead shows where things are now, with drops running from it into the marker; firm stops hold on harder. |
| | **Reaction Picker** (built, in review) | Origin, Commitment | The row rises out of the button on a neck and the reactions bud along it one after another; the one you're on swells out of the row; the pick is tossed back into the button on an arc, the old emoji is swallowed as it comes in, the button squashes and the new one bounces into place, and the count pops a beat later; the row gathers back along itself into the button on one ease. |
| | **Date Picker** (built, in review) | Origin, Letting go, Commitment | The calendar drips out of the field on a neck and wobbles as it lands (Select's motion); picking a day, the ink stretches across the grid from the old day on a neck and snaps over; a beat later the calendar is drawn back up into the field, which gulps it down and wobbles, and the old date melts into the new one. Changing month, the grid slides and the ink goes with it. With mode="range", the first press is the start and the days between fuse into one band that follows the pointer or keys along the weeks, melting out of one week's end and budding into the next; the second press is the end. Focus walks the days with the keys; no rings, only tints. Range Calendar (inline, always on the page) can reuse its grid and band. |
| | **Composer** (built, in review: attach, trays, pocket, send; suggestions, live sharing and a custom time next) | Origin, Belonging, Growth | A message field that takes attachments. Its attach button's kinds rise and run along over the field (Action Button's row), never on it. Pick one that needs choosing (Photos) and its drop swells and pours into a tray above the field, held to the button on a neck. What you pick in the tray buds off it and drops into the field, which grows a pocket on its top edge to take it; the thumbnail stays joined to the field on a neck, and its × melts it out as the pocket closes. Once something's attached, what you can ask about it (Describe, Improve, Extract text) buds out of the thumbnail as chips, and melts back when it goes. The tray pours back into the button when you're done. Only the shapes are goo, never the photos. |
| Selection | **Segmented Control** (built, in review) | Letting go | The capsule stretches to the new option, snaps off the old one and lands with a squash. |
| | **Tabs** (built, in review) | Letting go | The Segmented Control engine, as an underline. |
| | **Radio Group** (built, in review) | Letting go | The dot travels on a neck from the old choice to the new. |
| | **Toggle Group** (built, in review) | Belonging | Neighbouring picks fuse into one band (a weekday picker: Mon–Wed as one); releasing one in the middle pinches the band in two. Checkbox List's engine run along a row, with the band as thick as the buttons. |
| | **Chip Group** (built, in review) | Belonging | Chips of a kind join; drag one out and its neck snaps; drop it in another group and it's swallowed. Tag Input puts the same goo in a field. |
| | **Group Select** (built, in review) | Belonging, Growth | Seats or time slots side by side join and move as one; a seat buds when added and melts when removed. From Window Seat. |
| | **Range Calendar** (built, in review) | Belonging | The days between start and end fuse into one band while you drag, wrapping from one week to the next on a neck. It is Date Picker's range mode with inline set: no field, the calendar always on the page. |
| Drag and drop | **Drop Target** (built, in review) | Attraction, Commitment | Targets reach for the carried item and swallow it on drop; it snaps if you pull away. From Window Seat sockets, Best Seat. |
| | **Sortable List** (built, in review) | Attraction | Neighbours lean in as you lift an item, and the gap closes behind it. |
| | **Add to Cart** (built, in review) | Commitment | The item flies into the cart, which swallows it, and the count pops. |
| Navigation | **Pagination Dots** (built, in review) | Letting go | The current dot stretches to the next and snaps over. |
| | **Progress Steps** (built, in review) | Growth | Finished steps fuse into one bar. |
| | **Pull to Refresh** (built, in review) | Origin, Growth | New items wait as a pill hanging from the top edge; a tap or a pull pours them in, a row growing out of each bud. With nothing waiting, the pulled drop fetches and pours into what came back. |
| Feedback and overlays | **Toast Stack** (built, in review) | Growth, Belonging | Toasts of a kind merge into one with a count, and pull apart on hover or focus. |
| | **Badge** (built, in review) | Origin | The badge buds out of its icon; the count pops when it changes. |
| | **Popover** (built, in review) | Origin | The menu grows out of its button on a neck, and its items bud in. Covers tooltip. |
| | **Delete Items** (built, in review) | Removal | A bin buds in where you delete, its lid opens on its hinge, and what you delete is drawn into it as goo; the lid shuts and it goes. For a few seconds it offers Undo, which pours them back out, each drop growing back into its place. Not hold-to-delete: one press, and a way back. |
| | **Action Button** (built, in review) | Growth | Actions bud out of a floating button, each out of the one before on a neck that lets go as it lands, then grow their labels on short necks (all of them up or down; in a row, only the one you're on). Or, with a spread, they fan out round it on an arc (half a circle from the middle of a tab bar, a quarter from a corner): the button bursts, each action flying straight out on its own neck with a spray of small drops between them, and only the one you're on grows its label, outward. The one you're on swells. Closing, they gather back in; a pick is the last back, drawn into the button, which squashes. |
| | **Photo Viewer** (built, in review) | Origin, Letting go, Commitment | The thumbnail swells and a blob of the photo lifts out of it on a thick neck that stretches and snaps half way, leaving a drop in the slot to show where it goes back to; the blob floods out into the full photo, tongues running ahead of its edge, and settles sharp. Closing, it gathers back into a blob, the neck reaches out of the drop for it, it drips home, filling its slot back out into the thumbnail, which takes over with a pop. Picking another with one open, the open one drips home as the new one pours out. Only the shapes that reveal the photo are goo (its mask), never the photo, so photos stay sharp. It opens over the component's own box, so the thumbnails can sit anywhere inside it (a grid, a chat message, a listing's mosaic). |
| | **Expandable Card** (built, in review) | Origin, Letting go, Commitment | Photo Viewer's pour for content: a card's surface lifts out of the list as an ink blob on a neck that snaps and leaves a drop in its slot, floods out over the list and pales into the detail panel; closing, it gathers back to ink and drips home, filling its slot back out as the card with a pop. |
| | **Avatar Group** (built, in review) | Belonging | Stacked faces are joined, and spread apart on necks on hover; the one hovered pulls away a little. Takes photos or Blobs. Someone away turns their back. |
| Dot orbs | **Swarm** (built, in review) | Belonging, Attraction, Letting go | A flock of a few thousand fine grains on one ball that never changes: they crowd to the voice, fold into ribbons to think, race along slanted lanes to search, are thrown off by speech, settle into a sunflower spiral when done, and can't close its eye when it fails. Swarm, Bead and Lava are all made of the same fine grains, told apart by what holds them: nothing in Swarm, a thread in Bead, a glob in Lava. The ten orbs are one component (`Orb`, by `material`) with the same states and props, a page each. In all of them an error is a done that won't close: it shakes its head, gets nearly there, slips and tries again, never leaving its own shape. They differ in what they're made of, so each can be told from the others by outline alone. All take a voice level (0 to 1) and the side it's on; reduced motion holds a still pose per state. Any dot orb turns into any other with the same grains: they pour from where one has them to where the next wants them, splitting or running together when the counts differ. |
| | **Taffy** (built, in review) | Attraction, Commitment | A ball of pulled goo, its skin one close cloth of fine grains laid in rows that rise and fall over every pleat. Always the same ball; the pleats lie differently: rings from the voice, wrung round it like a twisted sweet to think, one sweeping comb to search, a ruffle round its edge when it speaks, even flutes when done, and when it fails it eats itself: one side folds in on a mouth, the cloth pours down its throat in three gulps, and it chokes and pops back. The graphics card moves the grains; without one they're set down one by one over plainer pleats. |
| | **Urchin** (built, in review) | Attraction, Growth, Letting go | Spike's points in fine grains: a ball whose grains run in lines up every spine, like iron filings on a magnet, each spine with its own patch of the ball so the skin never tears. The spines grow toward the voice, slide in to a tumbling belt to think, run round it as a crest to search, bristle to speak, settle short and even when done, and go limp and hang when it fails. Spike stays as the solid one, closest to the kit's goo. The graphics card lays the grains; without one they're set down one by one. |
| | **Shell** (built, in review) | Belonging, Letting go | A ball in plates, each drawn as rings of fine grains that follow its edge, with a core of grains inside. It opens on the side the voice is on, turns its halves against each other to think, sends a gap round itself to search, shuts when done, and when it fails its bottom half drops and hangs from the top by its core. |
| | **Bead** (built, in review) | Attraction, Belonging | A ball of threads strung with fine beads that never leave them. Each state is a pattern of its own, so a still is enough to tell it: crossing loops all over the ball, wound round a mouth that opens to the voice, upright threads closing into a sheaf that goes round to think, a tangle going over the whole ball to search, a waveform to speak, wound evenly when done, and torn open with loose ends when it fails. The one for small avatars. |
| | **Lava** (built, in review) | Belonging, Letting go, Origin | Globs of fine grains in a faint glass ball that never changes: they pool toward the voice, rise and sink to think, circle to search, leave a big one up to the right when it speaks, fill the ball when done, and one won't rejoin when it fails. Lit by the grains' size, as in a stippled drawing. The calmest of the ten. |
| Goo orbs | **Spike** (built, in review) | Attraction, Growth, Letting go | One solid mass that grows points like iron-filled goo near a magnet: toward the voice, in rows along folds that chase across it, a crest running round it, all over; short and even all over when done, caved in on one side when it fails. Drawn as a solid in four flat tones on the graphics card, or as a flat silhouette without one. Any goo orb melts into any other: one's goo draws in as the other's fills out, and the skin never breaks between. |
| | **Huddle** (built, in review) | Belonging, Letting go | Seven fat segments of goo held shut round one middle, like a peeled tangerine. It opens toward the voice like a flower; the segments wind round each other to think; one after another leans out to search; they jump apart to speak, turn to face you shut tight when done, and when it fails one peels away and hangs. |
| | **Glaze** (built, in review) | Attraction, Commitment, Letting go | Goo poured over a ball that never changes: it pools toward the voice, winds round in stripes to think, races round as a streak to search, is a belt with jumping edges to speak, sets like icing when done, and slides off and drips when it fails. |
| | **Knot** (built, in review) | Belonging, Commitment, Letting go | One thick rope of goo, tied with no ends: it fattens toward the voice, turns over and rolls through itself to think, a lump runs along it to search, it opens and ripples to speak, pulls tight when done, and when it fails it snaps and two ends hang. Huddle, Glaze and Knot share one way of drawing solid goo (`orb-solid.js`) in Spike's four flat tones; each has a flat drawing for when there's no graphics card. |
| Characters | **Blob** (built, in review) | Origin, Belonging | A little character made of the kit's goo: a body of one to four circles through the filter, two drops for eyes. A seed always gives the same one (shape, lobes, colour, an antenna drop on a neck or a sprout), so a whole family comes without drawing any. At rest it breathes, blinks and looks at the pointer, eyes first and body after. For agent and user avatars, empty states and placeholders. The base for Mascot, Blob avatars and the Pagination workout figure. It can look to one side or turn its back (`facing`), twisting round head first, with a little tail behind: for someone away or busy. |
| | **Mascot** (built, in review) | Attraction, Commitment, Origin, Removal | A Blob that shows what an agent is doing, by how its goo behaves: idle breathes and blinks; listening leans in and reaches an arm toward the input; thinking buds a drop off the top that circles and melts back; speaking pulses its mouth drop with a `level` and pops little drops; done gulps, wobbles, smiles and buds a tick; error shudders and drips a drop in the danger colour; sleeping sags, shuts its eyes and buds bubbles that float off. Between states the face flows through the goo (eyes merge, split, reshape) rather than swapping. Its colour stays the accent, but its shade shifts a step with its mood (a little brighter when done or delighted, dimmer when sleeping or deflated), so it follows the picker; only errors use the danger red. With `colors` on, each state wears a colour of its own instead (blue idle, teal listening, purple thinking, amber speaking, green done, red error, slate asleep), shared as CSS variables for dots and badges beside it. `role="img"` named by its state, with an optional live region. It turns its back too, say while a password is typed. |
| | **Persona** (built, in review) | Origin, Commitment, Attraction, Removal | The agent's full figure, for the places it is the whole screen. Idle, it's a lone floating head; at work, a drop swells from under its chin, runs into a broad lit neck and spreads into shoulders that fade into the page (back at idle it draws back in). The head is a smooth skull (broad crown, soft narrower chin) with a face of light: oval eyes that glow onto the cheeks, lids that make the moods, a thin lopsided mouth. Filled with gradients and drifting colour, a glow round it: the one character with gradients, by Bhaskar's call (Dec 13). Each state has its own colours, face and pose (Mascot's states); error swells the head into a crown of goo spikes; sleeping droops and goo z's rise off it. A cool back light on its far edge gives it depth. `palette="accent"` uses shades of the accent instead. Takes Mascot's props. |

Order: one component at a time, each finished and reviewed before the next. Switch first (it sets up the stretch, snap and land that Segmented Control, Tabs, Radio Group and Pagination Dots reuse), then Segmented Control and Tabs, then Range Slider; the rest after.

Characters (added Dec 9): Blob first, since Mascot, Blob avatars and the workout figure all build on it; then Mascot; Avatar Group takes Blobs after that. They are the kit's own: faces of goo drops, not drawn or pixel faces, and every state is told by what the goo does. Reduced motion holds still poses and cuts between them.

The Inputs added on Dec 8 are built in the order listed (Select, Search Field, File Upload, Checkbox List, then the trials). A trial stays only if, once built and tuned, its goo shows something a plain version can't.

Specs to settle per component before building: props, states (idle, hover, pressed, dragging, disabled, invalid), the keyboard map, ARIA roles, the reduced-motion behaviour, and what the X clip shows (a 6–10s loop).

### Phase 3: site and registry
- [x] Docs entries (one file per component) drive the docs pages, `registry.json` and the agent guide in `skills/goo-kit`. Installs straight from the GitHub repo, private or public.
- [ ] When the site is live: serve `registry.json` and each item from it (`shadcn build` into `public/r/`), so agents can browse it through shadcn's MCP server, and each docs page as Markdown with an `llms.txt`.
- [ ] **Landing:** the thesis in one line, then a grid of live components. Each card says the relationship it shows ("Belonging", "Attraction" and so on): that's the story. Then the install command and an email list.
- [ ] **Docs:** install, theming, each component with a live demo, props, the keyboard map and an accessibility note.
- [ ] Recorders for the site's posters and the X clips. Transparent takes for the portfolio.

### Phase 4: launch
- [ ] An X clip per component, one every day or two, before the launch post.
- [ ] Launch post: a 10–15s montage, the site link, the thesis line.
- [ ] The README: install, the components table, how to add one.

## Risks and how to handle them

| Risk | Mitigation |
|---|---|
| Reads as just another goo effect | The relationship framing everywhere (pitch, card labels, docs). Avoid single-control goo pieces beyond the slider. Keep our own look and accent. |
| SVG filter cost (blur on big regions, Safari) | Tight filter regions, few nodes, blur no more than 4.4. Profile early in Phase 1. Fall back to plain shapes when the frame time is bad. |
| Colours muddying in the blur | One ink per layer (principle 2). The `feComposite atop` variant keeps the source shapes crisp over the goo. |
| Accessibility treated as an afterthought | Principles 4, 6 and 10 are part of each component's done criteria, not a later pass. |
| Scope creep | v0.1 is eight components. Ideas go to a backlog: OTP fuse, sortable list with neighbours that bulge, pagination dots, stepper progress, pull to refresh drip, multi-select table rows, a map pin cluster that merges and splits on zoom. |
