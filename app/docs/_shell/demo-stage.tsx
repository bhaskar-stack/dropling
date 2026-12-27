"use client";

/*
  The demo stage: one component at a time, on a bench of its own.

  Each component page opens on this. A scene is one way the component gets
  used; the switcher under it picks the scene, and it's the kit's own
  Segmented Control, so every page shows a second component at work. Every
  scene is centred across the stage, with no caption: what's worth knowing (a key,
  a gesture) is on the page below, not under the demo. The demos' colour sits in the stage's corner, on the thing it changes:
  a column down the right edge, so it takes no height (a row across the top
  on a phone, where the side is too narrow). Reduced motion is in the header,
  by the theme, since it changes the whole page. The switcher itself stays in
  the site's black and white.

  The stage is one height whatever the scene: the scene gets a fixed box and
  sits at its top, so anything that opens downwards (a menu, a list) has the
  room under it, and moving between scenes or pages never makes the page jump. A component that grows a long way down (a file list under
  its drop zone) asks for a taller stage, the same on every scene; its scene
  can fill the box, and anything at its foot sits 24px above the switcher.

  On a phone that room would be most of the screen with nothing in it, so there
  the stage is as tall as its tallest scene: a menu opens over what's under it, as menus
  do, and the switcher keeps its place whichever scene is picked. If a scene has grown past
  that while it was used, the stage stays as tall as it got.
*/

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { SegmentedControl } from "../../../components/segmented-control/segmented-control";
import { AccentPicker } from "./preferences";

export interface Scene {
  /** Short: it's the switcher's label. */
  name: string;
  demo: ReactNode;
}

/** tall: for a component that grows a long way down. roomy: 80px more, for scenes whose card holds a list or
    a panel that reads cramped at the usual height (the card grows to match, so it still sits 41px clear).
    phone: how tall the tallest scene is on a phone, in px, with the padding round it.
    corner: a control for every scene, at the top left, across from the colours.
    foot: a control of the demo's own, where the scenes would be, for when there's only one. */
export function DemoStage({ scenes, tall = false, roomy = false, phone = 0, corner, foot }: { scenes: Scene[]; tall?: boolean; roomy?: boolean; phone?: number; corner?: ReactNode; foot?: ReactNode }) {
  const [name, setName] = useState(scenes[0].name);
  const scene = scenes.find((s) => s.name === name) ?? scenes[0];
  const box = useRef<HTMLDivElement>(null), [held, setHeld] = useState(phone);
  const pick = (next: string) => {
    if (matchMedia("(max-width: 639px)").matches) setHeld(Math.max(held, box.current!.offsetHeight));
    setName(next);
  };
  return (
    <div className="demo-stage relative flex flex-col rounded-2xl border border-line">
      <div className="flex items-center justify-end p-3 max-sm:isolate sm:pointer-events-none sm:absolute sm:inset-x-0 sm:top-0 sm:z-10 sm:items-start sm:*:pointer-events-auto">
        {corner && <div className="mr-auto">{corner}</div>}
        <AccentPicker />
      </div>
      {/* over the rows either side of it on a phone, where a menu can come down over them. Those two are closed off rather than
          this one lifted: in a layer of its own, a deleted row's goo can't get behind the words round it, and pours across them */}
      <div ref={box} key={scene.name} className={`flex max-sm:relative max-sm:min-h-(--held) ${tall ? (roomy ? "pb-6 sm:h-136" : "pb-6 sm:h-116") : roomy ? "pb-8 sm:h-113" : "pb-8 sm:h-93"} w-full items-start justify-center px-6 pt-5 sm:px-15 sm:pt-8`} style={{ "--held": `${held}px` } as CSSProperties}>
        {scene.demo}
      </div>
      <div className="flex flex-col items-center gap-2.5 px-3 pb-5 max-sm:isolate sm:px-6">
        {scenes.length > 1 && (
          /* more scenes than fit across a phone, and the row scrolls */
          <div className="max-w-full rounded-2xl max-sm:overflow-x-auto">
            <SegmentedControl aria-label="Demo" className="demo-stage-scenes" value={scene.name} onValueChange={pick}
              options={scenes.map((s) => ({ value: s.name, label: s.name }))} />
          </div>
        )}
        {foot}
      </div>
    </div>
  );
}
