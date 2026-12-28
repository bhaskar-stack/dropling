# Orb

The goo as a voice or chat agent's presence: how it gathers and moves says whether it's listening, thinking, searching, speaking, done or stuck.

```bash
npx shadcn@latest add https://dropling.live/r/orb.json
```

## Example

```tsx
"use client";

import { Orb } from "@/dropling/components/orb/orb";

/* one size and material for one agent, everywhere it shows. level takes a function, read every frame, so a mic's level never re-renders the page */
export function VoiceAgent({ state, micLevel }: { state: "listening" | "thinking" | "speaking"; micLevel: () => number }) {
  return <Orb material="spike" name="Assistant" size={160} state={state} level={micLevel} />;
}
```

## Which one

- **Bead** (`material="bead"`): A ball of threads strung with fine beads, for a voice agent. The beads never leave their thread; how the threads lie says what it's doing. An agent's avatar beside its messages: it stays a clear round shape, even at 24px.
- **Glaze** (`material="glaze"`): Goo poured over a ball, for a voice agent. Where it has run to says what it's doing. Hands-free help seen from across a room, like a kitchen: each state covers the ball differently, so it can be told at a glance.
- **Huddle** (`material="huddle"`): Seven fat segments of goo round one middle, for a voice agent. How tightly they hold together says what it's doing. An agent that works for a group, or keeps many things together: a shared calendar, a team, a trip.
- **Knot** (`material="knot"`): One thick rope of goo, tied, for a voice agent. How it turns, loosens and pulls tight says what it's doing. An agent that works through tangles: a bill that's wrong, a plan that clashes, a long thread.
- **Lava** (`material="lava"`): Globs of fine grains in a glass ball, for a voice agent. They join when they meet and pinch apart again, as in a lava lamp. Where it's there for a while: a meeting, a long call, a screen left open. It's the calmest of the ten.
- **Shell** (`material="shell"`): A ball in plates, each ringed with fine grains like a tortoise's, for a voice agent. It comes apart to work, and shuts when it's sure. An agent that digs through things: files, mail, a long list. It parts its plates to look underneath.
- **Spike** (`material="spike"`): One solid mass of goo that grows points, for a voice agent, the way iron-filled goo does near a magnet. Dictation, or anywhere it only has to hear you well: nothing shows how loud you are more plainly.
- **Swarm** (`material="swarm"`): A flock of fine grains on a ball, for a voice agent. Where they gather and how they fly says what it's doing. An agent working through many things at once: sources, files, messages.
- **Taffy** (`material="taffy"`): A pleated ball of fine grains for a voice agent. Its folds say what it's doing. A voice call, or anywhere it's the main thing on screen: its pleats are fine, so give it 96px or more.
- **Urchin** (`material="urchin"`): A ball of fine grains that grows spines, for a voice agent. How they stand says what it's doing. An agent that works things you can't see, like a home or a server, and may have to try again: nothing shows a failed try more plainly.

**Not for:** An agent with a face and moods beside a chat (use Mascot), or one that's the whole page (Persona).

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `material` | `"swarm" \| "taffy" \| "spike" \| "urchin" \| "shell" \| "bead" \| "lava" \| "huddle" \| "glaze" \| "knot"` | `"swarm"` | Which orb it is, from the list above. Installing one brings all ten. |
| `state` | `"thinking" \| "searching" \| "listening" \| "speaking" \| "done" \| "error"` | `"listening"` | What the agent is doing. Done is also how it rests between jobs. |
| `level` | `number \| (() => number)` | `0` | The voice, 0 to 1: how far it reacts to what it hears while listening, and to its own voice while speaking. A function is read every frame, for a mic's or a player's level. |
| `toward` | `"down" \| "up" \| "left" \| "right"` | `"down"` | Where the voice is, so it turns that way while listening. |
| `size` | `number` | `96` | Width and height in px, with room round it for the goo to move. Most are drawn with fewer, bigger parts as they get smaller, and suit 32 and up; Swarm and Bead stay fine at any size. |
| `name` | `string` | `"Assistant"` | Who it is, for its label: "Assistant, thinking". |
| `labels` | `Partial<Record<state, string>>` | – | The words for each state in its label and announcements, to change them or translate them. |
| `announce` | `boolean` | `false` | Say each change of state through a polite live region. |
| `touch` | `boolean` | `true` | The goo answers a pointer passing over it. It's only for feel, and does nothing. |

## Keyboard

- **Tab:** Passes over it: it isn't a control, so it never takes focus.

## Accessibility

- It's an image (role="img") named by its name and state, like "Assistant, listening", so the state is there whenever it's read.
- With announce, each change of state is also said through a polite live region (role="status"). Turn it on only when nothing else on the page says what the agent is doing, so it isn't said twice.
- The words for each state can be changed or translated with labels; an error reads "ran into a problem" by default.
- The state is never told by colour: each state gathers, moves or opens differently, and holds a pose of its own when motion is reduced.

## Reduced motion

Each state is a still pose, and changes cut from one to the next. It doesn't follow the pointer.
