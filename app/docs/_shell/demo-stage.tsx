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
  the stage is as tall as its scene: a menu opens over what's under it, as menus
  do, and going to another scene the stage glides to its height, so the switcher
  is seen to move rather than turning up somewhere else.
*/

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { reduced } from "../../../core/spring.js";
import { SegmentedControl } from "../../../components/segmented-control/segmented-control";
import { AccentPicker } from "./preferences";

export interface Scene {
  /** Short: it's the switcher's label. */
  name: string;
  demo: ReactNode;
}

/** tall: for a component that grows a long way down. roomy: 80px more, for scenes whose card holds a list or
    a panel that reads cramped at the usual height (the card grows to match, so it still sits 41px clear).
    foot: a control of the demo's own, where the scenes would be, for when there's only one. */
export function DemoStage({ scenes, tall = false, roomy = false, foot }: { scenes: Scene[]; tall?: boolean; roomy?: boolean; foot?: ReactNode }) {
  const [name, setName] = useState(scenes[0].name);
  const scene = scenes.find((s) => s.name === name) ?? scenes[0];
  const box = useRef<HTMLDivElement>(null), was = useRef(0);
  const pick = (next: string) => { was.current = box.current!.offsetHeight; setName(next); };
  useLayoutEffect(() => {
    const from = was.current, to = box.current!.offsetHeight;
    was.current = 0;
    if (!from || from === to || reduced()) return;
    const glide = box.current!.animate([{ height: `${from}px`, overflow: "clip" }, { height: `${to}px`, overflow: "clip" }], { duration: 320, easing: "cubic-bezier(.3, .8, .3, 1)" });
    return () => glide.cancel();
  }, [name]);
  return (
    <div className="demo-stage relative flex flex-col rounded-2xl border border-line">
      <div className="flex justify-end p-3 sm:absolute sm:top-0 sm:right-0 sm:z-10">
        <AccentPicker />
      </div>
      {/* above the switcher on a phone, where a menu can come down over it */}
      <div ref={box} key={scene.name} className={`flex max-sm:relative max-sm:z-1 ${tall ? (roomy ? "pb-6 sm:h-136" : "pb-6 sm:h-116") : roomy ? "pb-8 sm:h-113" : "pb-8 sm:h-93"} w-full items-start justify-center px-6 pt-5 sm:px-15 sm:pt-8`}>
        {scene.demo}
      </div>
      <div className="flex flex-col items-center gap-2.5 px-3 pb-5 sm:px-6">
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
