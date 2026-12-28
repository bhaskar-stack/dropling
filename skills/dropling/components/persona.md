# Persona

The agent as a whole figure that acts out what it's doing: a goo person, the Mascot grown up, or a portrait.

```bash
npx shadcn@latest add https://dropling.live/r/persona.json
```

## Example

```tsx
import { Persona } from "@/dropling/components/persona/persona";

export function VoiceScreen({ state, level }: { state: "idle" | "listening" | "thinking" | "speaking"; level: number }) {
  return <Persona name="Pip" size={280} state={state} level={level} announce />;
}
```

## When to use

- Screens where the agent is the whole page: an assistant's landing, voice mode, onboarding.
- A large, expressive presence: a lone head that pours out a body when it gets to work.
- A tile in a call or a voice screen: the portrait fills its own frame.

**Not for:** Small spots beside a chat or an input: use Mascot.

## States

- **Idle:** A lone head, breathing and turning to the pointer.
- **Listening:** Its body pours out; it leans in and cups a hand behind its ear.
- **Thinking:** Its chin in its hand, the other arm folded under.
- **Speaking:** Its mouth opens with the voice, and its hands rise with it.
- **Done:** Both arms up, grinning.
- **Error:** Melts down into its own shoulders.
- **Sleeping:** Slumps onto its folded arms and breathes slowly.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `figure` | `"person" \| "mascot" \| "portrait"` | `"person"` | Who it is: a goo person with hair, the Mascot grown up, or a portrait, close up in a frame, which does with its head what the others do with their hands. Change it and one grows into the next. |
| `state` | `"idle" \| "listening" \| "thinking" \| "speaking" \| "done" \| "error" \| "sleeping"` | `"idle"` | What the agent is doing. |
| `intensity` | `number` | `0.5` | How hard it's working, 0 to 1: it fidgets quicker as it thinks, and breathes faster. |
| `level` | `number` | – | The voice, 0 to 1: opens its mouth and lifts its hands when speaking. Leave it out and it babbles on its own. |
| `body` | `boolean` | `true` | Let the body pour out of the head whenever it's at work (any state but idle). false keeps just the head. The portrait never has one. |
| `colors` | `boolean \| Partial<Record<state, string>>` | `false` | Give each state a colour of its own instead of the accent: the kit's, or yours. They're also CSS variables, like --dl-persona-thinking. |
| `size` | `number` | `280` | Width and height in px. |
| `name` | `string` | `"Assistant"` | Who it is, for its label: "Assistant, thinking". |
| `labels` | `Partial<Record<state, string>>` | – | The words for each state in its label and announcements. |
| `announce` | `boolean` | `false` | Read state changes aloud through a polite live region. |
| `watch` | `boolean` | `true` | Turn toward the pointer when idle, and look about when left alone. |

## Keyboard

- **Tab:** Passes over it: it isn't a control, so it never takes focus.

## Accessibility

- It's an image (role="img") named by its name and state, like "Assistant, thinking".
- With announce, each change of state is also said through a polite live region (role="status"). Turn it on only when nothing else on the page says what the agent is doing.
- The state never rests on colour alone: each has its own pose and face as well (melted into a puddle for an error, both arms up for done).
- Its eyes and mouth are in the colour that sits on the accent, so they keep their contrast on every shade, on light pages and dark.
- A poke (click or tap) is only for delight and does nothing else, so there's nothing a keyboard user misses.

## Reduced motion

Each state is a still pose that cuts to the next: the hand at its ear, its chin in its hand, the puddle, the slump. The body is simply there or not, and one figure cuts to another. No breathing, blinking, following the pointer or reacting to a poke.
