---
name: dropling
description: Add and use Dropling, a set of React components whose gooey motion shows how things relate (sliders, switches, selects, date pickers, drag and drop, toasts, AI agent orbs and characters, and more). Use when a task mentions Dropling, goo, gooey or liquid UI, when a project has a dropling/ folder or --dl- tokens, or when someone wants an animated agent orb or mascot in React.
license: MIT with the Commons Clause (free to use, including commercially; not to be resold)
---

# Dropling

React components installed as source into one `dropling/` folder. The goo is there to show how things relate: a group moves as one, a target reaches for what you carry, a menu grows out of its button.

## Choose

1. Read [components.md](components.md), the list of every component and what it's for.
2. Open the page of each one you might use, in `components/`. Read "When to use" and "Not for" first: "Not for" names the better one.
3. If nothing fits, use the project's own components. There is no goo button, text field or dialog on purpose, because goo there would only be decoration. Don't build one.

## Install

```bash
npx shadcn@latest add bhaskar-stack/dropling/slider bhaskar-stack/dropling/switch
```

It brings in everything the component needs, and works without a `components.json` or Tailwind. Files land in `dropling/`, or `src/dropling/` in a project with a `src` folder. Keep that layout: the files import each other by relative path. Keep `dropling/LICENSE` too; the licence asks for it.

If the repository is private, the person needs access to it and the GitHub CLI signed in (`gh auth login`). Ask them to sign in; don't copy the source from somewhere else.

Once per project:

- **Tokens.** Add `import "@/dropling/theme/tokens.css";` where the app starts: `app/layout.tsx` in Next.js, `src/main.tsx` in Vite. Without it the components have no colour.
- **TypeScript.** Set `"allowJs": true` in the tsconfig that covers `dropling/`. The engines are plain JS with their types in comments, and a strict project reports errors without it. Next.js already has it on. Vite's template doesn't: there it goes in `tsconfig.app.json`.
- **Page colours.** The tokens don't paint the page. If it has no background of its own, give `body` `background: var(--dl-color-bg)` and `color: var(--dl-color-fg)`. They do set `color-scheme: light dark` on `:root`.
- **Tailwind.** Import the tokens before it, so utility classes still win.
- **React 19** is required.

## Use

Copy the example from the component's page and change it. It's checked against the real props.

- Imports are `@/dropling/components/<name>/<name>`. Without an `@/` alias, use a relative path.
- In Next.js's App Router, a file that holds state or passes a function to a component needs `"use client"`. The examples that need it have it; keep the line when you copy one.
- `onValueChange` gives you the new value, not an event. Pass `value` with it to control the component, or `defaultValue` to let it keep its own.
- Give every control a name: `aria-label`, or `aria-labelledby` where the words are already on the page.
- Every component takes `className` and `style` for its place in the layout: width, margin, grid position.
- Fields fill their container. The two sliders are 300px wide until you set `--dl-slider-width` or `--dl-range-slider-width`, on them or above them; `100%` fills.
- Goo can be drawn past a component's own box (a slider's bubble at either end, a menu opening), so a parent with `overflow: hidden` cuts it off. You don't need to add padding for it.

## Match the project's look

Override the tokens after importing them. Don't edit colours inside `dropling/`.

```css
:root, [data-dl-theme] {
  --dl-color-accent: light-dark(#1f6b4a, #5fbf92);          /* what's on or picked */
  --dl-color-accent-contrast: light-dark(#ffffff, #0a0a0a); /* text on the accent */
  --dl-color-accent-text: light-dark(#1f6b4a, #5fbf92);     /* the accent as text */
}
```

- A dark brand colour disappears on a dark page, so give it a lighter partner there, as above. One colour that passes on both can stay a single value.
- `--dl-color-ink` and `--dl-color-ink-contrast` are the main shapes, such as a slider's thumb, and the text on them.
- `--dl-color-bg`, `--dl-color-surface`, `--dl-color-fg`, `--dl-color-muted` and `--dl-color-line` are the page. Point them at the project's own variables if it has them.
- Text takes the page's font. The few small labels in mono use `--dl-font-mono`.
- Light and dark follow the system. If the project has its own theme switch, set `data-dl-theme="light"` or `"dark"` along with it, usually on `<html>`. It can go on part of a page too: give that part its own background and text colour, and keep both selectors above so your colours turn over there as well.
- Check contrast after a change: 4.5:1 for text, 3:1 for a control's edges and state.

## Leave these as they are

- **Focus.** Keyboard focus is a drop of ink under the control, already built in. Don't add rings, outlines or glows.
- **Flat surfaces.** No drop shadows, and corners of 16px at most.
- **Icons.** Components that take an `icon` want one from `@hugeicons/core-free-icons`, passed as it is, not as an element.
- **Motion.** Reduced motion is handled. Don't add your own transitions to a component's insides.
- **One orb per agent.** Keep the same `material` everywhere that agent shows, and change only its `state`.

## Before you finish

1. Run the project's type check and build.
2. Look at the screen in light and dark, and at phone width.
3. Go through it with the keyboard, and once with reduced motion on.
