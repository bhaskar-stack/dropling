# Avatar Group

A stack of faces that fans out to show who's there, and shows people joining and leaving as it happens.

```bash
npx shadcn@latest add https://dropling.live/r/avatar-group.json
```

## Example

```tsx
import { AvatarGroup } from "@/dropling/components/avatar-group/avatar-group";

export function Attendees() {
  return (
    <AvatarGroup
      label="Going"
      max={4}
      people={[{ name: "Ana Ruiz" }, { name: "Tom Becker" }, { name: "Mei Lin" }, { name: "Omar Said" }, { name: "Priya Nair" }]}
    />
  );
}
```

## When to use

- Who's here: people viewing a doc, members of a channel, guests on an invite.
- A small group shown in little space, with the names a hover or a key away.

**Not for:** Long member lists: show a list with names written out.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `people` | `{ name: string; src?: string; away?: boolean }[]` | – | Who's in the group. A face without a photo is the Blob for that name. Someone away turns their back (a photo fades). |
| `size` | `number` | `36` | Face size in px, rim included. At 36 each face's visible slice is at least 24px wide. |
| `max` | `number` | – | Most faces to show; the rest fold into a "+N" face that lists them. Pressing it pours them out of it, and pressing again drains them back. |
| `rowSize` | `number` | – | Faces per row; past it they wrap onto the next row, which fuses with the one above. Defaults to one row, or to max + 1 with max. |
| `expandable` | `boolean` | `true` | Whether "+N" opens to pour out everyone it holds. Turn it off when it's only a count, such as a waitlist of thousands. |
| `label` | `string` | – | Names the group. Defaults to a count with the first names. |
| `anchor` | `"auto" \| "start" \| "end" \| "center"` | `"auto"` | Which edge stays put as the faces fan out. Auto grows toward the side with room in the parent, so the group stays in its frame. |
| `onSelect` | `(index: number) => void` | – | Makes each face a button, called with the person's index. |

## Keyboard

- **Tab:** With onSelect, moves into the group (one tab stop) and fans it out. Without it, only the "+N" face takes focus, if there is one.
- **← → ↑ ↓:** Move between faces; the one focused pulls away from the row and shows its name.
- **Home / End:** First or last face.
- **Enter / Space:** Select the face; on "+N", pour out everyone it holds (and fold them back).
- **Escape:** Hide the name pill.

## Accessibility

- The group is a named group ("5 people: Ada, Bea and 3 more"); each face is an image or a button named for its person, and "+N" names everyone it hides.
- Someone away has it in their name ("Ada, away"), so it isn't told by the turn or the fade alone.
- "+N" is a button with aria-expanded; pressing it shows everyone (and the group's name already lists the count).
- People joining and leaving change the group's name; the component doesn't announce each one, so a live list can say it in a way that suits the page.
- Focus shows as the fan, the lift and the name pill, with no ring.
- At the default size each face's visible slice is at least 24px wide, and pointing at it fans the faces apart before you click (WCAG 2.5.8).
- The name pill can be pointed at without closing and is hidden with Escape (WCAG 1.4.13). It repeats the accessible name, so nothing is only in it.
- The goo is drawn in an aria-hidden svg.

## Reduced motion

The faces still fan out and gather, but jump there: no ripple, no lift wobble. Blob faces hold still.
