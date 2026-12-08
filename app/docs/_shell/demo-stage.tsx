"use client";

/*
  The demo stage: one component at a time, on a bench of its own.

  Each component page opens on this. A scene is one way the component gets
  used; the switcher under it picks the scene, and it's the kit's own
  Segmented Control, so every page shows a second component at work. Every
  scene is centred on one line, the component and then a note on what to try,
  and the two things that change how the demos look (their colour, and
  whether motion is reduced) sit in the stage's corner, on the thing they
  change. The switcher itself stays in the site's black and white.

  The stage is one height whatever the scene: the scene gets a fixed box
  and sits in its middle, and the note gets room for two lines (three on a
  phone), so moving between scenes or pages never makes the page jump.
*/

import { useState, type ReactNode } from "react";
import { SegmentedControl } from "../../../components/segmented-control/segmented-control";
import { AccentPicker, MotionSwitch } from "./preferences";

export interface Scene {
  /** Short: it's the switcher's label. */
  name: string;
  /** One line on what to try. */
  note: string;
  demo: ReactNode;
}

export function DemoStage({ scenes }: { scenes: Scene[] }) {
  const [name, setName] = useState(scenes[0].name);
  const scene = scenes.find((s) => s.name === name) ?? scenes[0];
  return (
    <div className="demo-stage flex flex-col rounded-2xl border border-line">
      <div className="flex flex-wrap items-center justify-end gap-2 p-3">
        <AccentPicker />
        <MotionSwitch />
      </div>
      <div key={scene.name} className="flex h-80 w-full items-center justify-center px-6 py-8 sm:px-10">
        {scene.demo}
      </div>
      <div className="flex flex-col items-center gap-4 px-6 pb-6">
        <p className="h-15 max-w-md text-center text-sm text-balance text-muted sm:h-10">{scene.note}</p>
        {scenes.length > 1 && (
          <SegmentedControl aria-label="Demo" className="demo-stage-scenes" value={scene.name} onValueChange={setName}
            options={scenes.map((s) => ({ value: s.name, label: s.name }))} />
        )}
      </div>
    </div>
  );
}
