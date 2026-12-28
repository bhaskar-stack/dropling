# Mascot

A drop of goo with a face, that shows what an agent is doing by the shape it takes.

```bash
npx shadcn@latest add https://dropling.live/r/mascot.json
```

## Example

```tsx
import { Mascot } from "@/dropling/components/mascot/mascot";

export function ChatHeader({ status }: { status: "ready" | "streaming" | "failed" }) {
  return <Mascot name="Pip" size={56} state={status === "streaming" ? "thinking" : status === "failed" ? "error" : "idle"} />;
}
```

## When to use

- The face of an assistant or AI feature, beside a chat or an input.
- Showing what an agent is doing at a glance.

**Not for:** Screens where the agent is the whole page: use Persona.

## States

- **Idle:** Breathes, blinks, looks about and turns toward the pointer.
- **Listening:** Leans toward the input and grows an ear that swells with the voice.
- **Thinking:** Its curl winds up like soft serve, faster the harder it works.
- **Speaking:** Its mouth opens with the voice, and each word runs up its curl.
- **Done:** Squashes, hops twice with its arms up and lands grinning.
- **Error:** Melts into a puddle, its eyes sliding down.
- **Sleeping:** Sinks flat, eyes shut, with a bubble that fills as it breathes out.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `state` | `"idle" \| "listening" \| "thinking" \| "speaking" \| "done" \| "error" \| "sleeping"` | `"idle"` | What the agent is doing. |
| `intensity` | `number` | `0.5` | How hard it's working, 0 to 1: its curl winds tighter and faster, and it breathes quicker. |
| `level` | `number` | – | The voice, 0 to 1: drives its mouth when speaking and its ear when listening. Leave it out and it babbles on its own. |
| `toward` | `"down" \| "up" \| "left" \| "right"` | `"down"` | Where the input is, so listening leans that way and grows its ear on that side. |
| `seed` | `string \| number` | `"mascot"` | Its build, a little wider, taller or wider-eyed: the same seed always gives the same Mascot, so a product can pick its own. |
| `size` | `number` | `96` | Width and height in px. |
| `name` | `string` | `"Assistant"` | Who it is, for its label: "Assistant, thinking". |
| `labels` | `Partial<Record<state, string>>` | – | The words for each state in its label and announcements, to change them or translate them. |
| `colors` | `boolean \| Partial<Record<state, string>>` | `false` | Give each state a colour of its own instead of the accent: true for the kit's, or your own for any of them. Also set as --dl-mascot-idle, --dl-mascot-thinking… for the rest of the page. |
| `facing` | `"front" \| "left" \| "right" \| "away"` | `"front"` | Which way it faces, in any state. Turn it away while someone types a password, or when it's busy with something else. |
| `sound` | `boolean \| number` | `false` | Give it a voice, made from code: true, or how loud from 0 to 1. A poke pops, done is two hops and a cheer, and an error sags. Its size and seed set its note. Nothing plays before the first click, tap or key on the page. |
| `announce` | `boolean` | `false` | Read state changes aloud through a polite live region. |
| `watch` | `boolean` | `true` | Follow the pointer when idle, and fidget when left alone. |

## Keyboard

- **Tab:** Passes over it: it isn't a control, so it never takes focus.

## Accessibility

- It's an image (role="img") named by its name and state, like "Assistant, thinking", so the state is there whenever it's read.
- With announce, each change of state is also said through a polite live region (role="status"). Turn it on only when nothing else on the page says what the agent is doing, so it isn't said twice.
- The words for each state can be changed or translated with labels; an error reads "ran into a problem" by default.
- Facing away isn't announced. When it means something, say so on the page or through labels.
- A poke (click or tap) is only for delight and does nothing else, so there's nothing a keyboard user misses.
- Sound is off unless you turn it on, and never the only sign of anything: every sound goes with a move or a change of state you can see. Give people a way to turn it off.
- The state never rests on colour alone, with or without colors: every state has an outline of its own, so error is a puddle and done has its arms up, whatever the colour.
- With colors, the eyes turn white on the light theme and near black on the dark one, where the colours are lighter, so they keep their contrast on every state.

## Reduced motion

Each state is a still pose and changes cut from one to the next: the ear out, the curl wound, the mouth open, the arms up, the puddle, the bubble half full. No breathing, blinking, hopping or reacting, and it faces another way at once. With sound on, done and error are still heard, without the hops.
