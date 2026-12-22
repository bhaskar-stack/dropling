# Persona

The agent's full figure: a goo bust that grows its body and glows in its state's colours.

```bash
npx shadcn@latest add bhaskar-stack/goo-kit/persona
```

## Example

```tsx
import { Persona } from "@/goo/components/persona/persona";

export function VoiceScreen({ state, level }: { state: "idle" | "listening" | "thinking" | "speaking"; level: number }) {
  return <Persona name="Pip" size={280} state={state} level={level} announce />;
}
```

## When to use

- Screens where the agent is the whole page: an assistant's landing, voice mode, onboarding.
- A large, expressive presence that grows a body when it gets to work.

**Not for:** Small spots beside a chat or an input: use Mascot.

## States

- **Idle:** A lone head, breathing and watching you.
- **Listening:** Its body comes out; it leans in, glowing with the voice.
- **Thinking:** Turns its head side to side, glancing up.
- **Speaking:** Its mouth opens with the voice.
- **Done:** Grins with crescent eyes and nods.
- **Error:** Scowls as its head swells into goo spikes.
- **Sleeping:** Eyes shut, head drooping; goo z's rise off it.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `state` | `"idle" \| "listening" \| "thinking" \| "speaking" \| "done" \| "error" \| "sleeping"` | `"idle"` | What the agent is doing. |
| `intensity` | `number` | `0.5` | How hard it's working, 0 to 1: faster colours, a brighter glow, taller spikes. |
| `level` | `number` | – | The voice, 0 to 1: brightens the glow when listening, moves the mouth when speaking. Leave it out and it babbles on its own. |
| `body` | `boolean` | `true` | Let the body grow out of the head whenever it's at work (any state but idle). false keeps just the head. |
| `palette` | `"state" \| "accent"` | `"state"` | Each state's own colours, or shades of the accent to match a brand (an error still runs red). Every state's colours are also CSS variables, like --gk-persona-thinking. |
| `size` | `number` | `280` | Width and height in px. |
| `name` | `string` | `"Assistant"` | Who it is, for its label: "Assistant, thinking". |
| `labels` | `Partial<Record<state, string>>` | – | The words for each state in its label and announcements. |
| `announce` | `boolean` | `false` | Read state changes aloud through a polite live region. |
| `watch` | `boolean` | `true` | Turn its head toward the pointer when idle, speaking or done. |

## Keyboard

- **Tab:** Passes over it: it isn't a control, so it never takes focus.

## Accessibility

- It's an image (role="img") named by its name and state, like "Assistant, thinking".
- With announce, each change of state is also said through a polite live region (role="status"). Turn it on only when nothing else on the page says what the agent is doing.
- The state never rests on colour alone: each has its own pose and face as well (spikes and worried eyes for an error, a nod and a smile for done).
- Its eyes and mouth are light with a soft glow, so they read on every state's colours, on light pages and dark.
- A poke (click or tap) is only for delight and does nothing else, so there's nothing a keyboard user misses.

## Reduced motion

The body is simply there or not (idle is the head alone), with no growing in. The colours hold still, and each state is a still pose that cuts to the next: the head turned and glancing up for thinking, the head swollen into spikes for an error, the droop and three still z's for sleeping. No breathing, blinking or startling.
