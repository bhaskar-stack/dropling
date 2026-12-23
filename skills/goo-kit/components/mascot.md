# Mascot

A Blob that shows what an agent is doing by how its goo behaves.

```bash
npx shadcn@latest add bhaskar-stack/goo-kit/mascot
```

## Example

```tsx
import { Mascot } from "@/goo/components/mascot/mascot";

export function ChatHeader({ status }: { status: "ready" | "streaming" | "failed" }) {
  return <Mascot name="Pip" size={56} state={status === "streaming" ? "thinking" : status === "failed" ? "error" : "idle"} />;
}
```

## When to use

- The face of an assistant or AI feature, beside a chat or an input.
- Showing what an agent is doing at a glance.

**Not for:** Screens where the agent is the whole page: use Persona.

## States

- **Idle:** Breathes, blinks and watches the pointer.
- **Listening:** Leans in and reaches an arm toward the input.
- **Thinking:** Glances up as a drop buds off and circles its head.
- **Speaking:** Its mouth moves with the voice; little drops pop off.
- **Done:** Gulps, wobbles and smiles; a goo tick draws itself.
- **Error:** Shudders, looks worried and drips a red drop.
- **Sleeping:** Sags, shuts its eyes and blows bubbles.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `state` | `"idle" \| "listening" \| "thinking" \| "speaking" \| "done" \| "error" \| "sleeping"` | `"idle"` | What the agent is doing. |
| `intensity` | `number` | `0.5` | How hard it's working, 0 to 1: more drops, faster, and quicker breathing. |
| `level` | `number` | – | The voice, 0 to 1: drives the mouth when speaking and the reach when listening. Leave it out and it babbles on its own. |
| `toward` | `"down" \| "up" \| "left" \| "right"` | `"down"` | Where the input is, so listening leans and reaches that way. |
| `seed` | `string \| number` | `"mascot"` | Its body: the same seed always gives the same Mascot, so a product can pick its own. |
| `size` | `number` | `96` | Width and height in px. |
| `name` | `string` | `"Assistant"` | Who it is, for its label: "Assistant, thinking". |
| `labels` | `Partial<Record<state, string>>` | – | The words for each state in its label and announcements, to change them or translate them. |
| `colors` | `boolean \| Partial<Record<state, string>>` | `false` | Give each state a colour of its own instead of the accent: true for the kit's, or your own for any of them. Also set as --gk-mascot-idle, --gk-mascot-thinking… for the rest of the page. |
| `facing` | `"front" \| "left" \| "right" \| "away"` | `"front"` | Which way it faces, in any state. Turn it away while someone types a password, or when it's busy with something else. |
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
- The state never rests on colour alone, with or without colors: the error's red comes with worried eyes and a shudder, done's green or brighter shade with a smile and a tick.
- With colors, the eyes turn white on the light theme and near black on the dark one, where the colours are lighter, so they keep their contrast on every state.

## Reduced motion

Each state is a still pose and changes cut from one to the next: the arm reached out, one drop above its head, the mouth half open, the tick drawn, the red drop hanging, one bubble afloat, the sag and shut eyes. No breathing, blinking, fidgeting or reacting, and it faces another way at once. The sheen, the floor glow and the shade shift stay.
