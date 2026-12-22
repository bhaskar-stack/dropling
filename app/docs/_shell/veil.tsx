/* While a menu's out over a scene, what's behind it doesn't just dim: it fades away under the menu, into the
   panel's own colour, so no half-covered words show between its buttons. Goes last in a relative box, over what
   it hides and under the menu. */

const PANEL = "light-dark(#ececef, #252525)";   // DemoFrame's panel

export function Veil({ on, from = "bottom", size }: { on: boolean; from?: "bottom" | "right"; size: number }) {
  return (
    <span aria-hidden="true"
      className={`pointer-events-none absolute transition-opacity duration-200 motion-reduce:transition-none ${from === "bottom" ? "inset-x-0 bottom-0" : "inset-y-0 right-0"} ${on ? "opacity-100" : "opacity-0 delay-150"}`}
      style={{ [from === "bottom" ? "height" : "width"]: size, background: `linear-gradient(to ${from === "bottom" ? "top" : "left"}, ${PANEL} 72%, transparent)` }} />
  );
}
