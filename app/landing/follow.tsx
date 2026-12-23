"use client";

/* The landing page. One drop runs all the way down it: the headline's full stop falls, and becomes the ink of each
   component it comes to. Every one of them is the real thing, to be tried once the drop is in. */

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { Mascot } from "../../components/mascot/mascot";
import { Slider } from "../../components/slider/slider";
import { Switch } from "../../components/switch/switch";
import { Framed as Project } from "../docs/_demos/tabs";
import { DemoFrame } from "../docs/_shell/demo-frame";
import { Pages } from "./pages";
import { Shell, Stop } from "./shell";
import { Traveller } from "./travel";

/* splitting a bill: what the slider is for */
function Tip() {
  const [tip, setTip] = useState(15);
  const each = (48 * (1 + tip / 100)) / 2;
  return (
    <DemoFrame heading="Dinner for two" status={`€${each.toFixed(2)} each`}>
      <span className="text-sm font-medium">Tip</span>
      <Slider aria-label="Tip" max={30} stops={[10, 15, 20]} value={tip} onValueChange={setTip} formatValue={(v) => `${v}%`} />
    </DemoFrame>
  );
}

export function Follow({ count }: { count: number }) {
  return (
    <Shell>
      <main>
        <Pages />
        <Traveller />
        <section data-land="" className="land-first">
          <h1>Things that belong together <i>stick together</i><span className="land-dot" /></h1>
          <p>{count} React components where the goo tells you what goes with what.</p>
        </section>
        <Stop title="It leans" rest="before it lets go." line="Flip it. The knob stretches as it crosses.">
          <Switch aria-label="Try the switch" className="land-switch" style={{ width: 156, height: 90 }} />
        </Stop>
        <Stop flipped title="It keeps hold" rest="of what it’s saying." line="Hold the thumb. The number grows out of it.">
          <div className="land-scene" style={{ "--gk-slider-width": "100%" } as CSSProperties}><Tip /></div>
        </Stop>
        <Stop title="It pulls across" rest="to the next one." line="Pick a tab. The marker stays joined on the way.">
          <div className="land-scene"><Project /></div>
        </Stop>
        <Stop flipped title="And now and then," rest="it looks back." line="Mascots, avatars and orbs, from the same drop.">
          <span className="land-body" /><div className="land-face"><Mascot size={340} watch /></div>
        </Stop>
        <section data-land="" className="land-last">
          <h2>{count} components. <i>One material.</i></h2>
          <Link className="land-go" href="/overview">See the components</Link>
        </section>
      </main>
    </Shell>
  );
}
