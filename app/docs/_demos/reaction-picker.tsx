"use client";

/* Live demos for Reaction Picker: reacting to a message, a post you've
   already loved, a team's own set of reactions on a release note, and a
   disabled one. Each leaves room above for the row to rise into. */

import { useState } from "react";
import { ReactionPicker, type Reaction } from "../../../components/reaction-picker/reaction-picker";
import { DemoStage } from "../_shell/demo-stage";

function Avatar({ initials, tone }: { initials: string; tone: string }) {
  return <span className={`grid size-8 flex-none place-items-center rounded-full text-xs font-semibold text-white ${tone}`}>{initials}</span>;
}

/* a chat message: three people have reacted, you haven't yet */
function Message() {
  const [mine, setMine] = useState<string | null>(null);
  return (
    <div className="flex w-80 flex-col gap-2 pt-24">
      <div className="flex gap-2.5">
        <Avatar initials="MA" tone="bg-[#7c6cf2]" />
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-xs text-muted"><span className="font-semibold text-fg">Maya</span> · 9:41</span>
          <p className="rounded-2xl rounded-tl-md border border-line bg-surface px-3.5 py-2.5 text-sm text-fg">
            Booked the cabin for the weekend. Lake view, wood stove, no wifi.
          </p>
          <div className="flex"><ReactionPicker aria-label="React to Maya's message" value={mine} onValueChange={setMine} count={3} /></div>
        </div>
      </div>
    </div>
  );
}

/* a post: you loved it already, so the button wears your heart; pick it again to take it back. The row rises over the photo */
function Post() {
  return (
    <div className="flex w-80 flex-col overflow-visible rounded-2xl border border-line bg-surface">
      <div className="h-28 rounded-t-2xl bg-[linear-gradient(160deg,#f6b17a,#e0607e_55%,#6b4fa0)]" aria-hidden="true" />
      <div className="flex flex-col gap-3 p-4">
        <p className="text-sm text-fg"><span className="font-semibold">Jonas</span> Last light over the harbour, from the ferry home.</p>
        <div className="flex items-center justify-between">
          <ReactionPicker aria-label="React to Jonas's post" defaultValue="love" count={127} />
          <span className="text-xs text-muted">14 comments</span>
        </div>
      </div>
    </div>
  );
}

/* a release note, with the team's own reactions */
const TEAM: Reaction[] = [
  { value: "ship", label: "Ship it", emoji: "🚀" },
  { value: "looking", label: "Looking", emoji: "👀" },
  { value: "done", label: "Done", emoji: "✅" },
  { value: "party", label: "Party", emoji: "🎉" },
];
function Release() {
  return (
    <div className="flex w-80 flex-col gap-2 pt-24">
      <div className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-4">
        <span className="text-xs font-medium uppercase tracking-wide text-muted">Release 4.2</span>
        <p className="text-sm text-fg">Offline mode is live for everyone. Drafts now save without a connection.</p>
        <div className="flex"><ReactionPicker aria-label="React to release 4.2" reactions={TEAM} count={8} /></div>
      </div>
    </div>
  );
}

/* the hero: a chat message */
export function Hero() {
  return <Message />;
}

export function Demos() {
  return (
    <DemoStage scenes={[
      { name: "Message", note: "Press the button, or rest the mouse on it: the reactions bud out of it one after another. Pick one and it falls back into the button.", demo: <Message /> },
      { name: "Post", note: "You've loved it already. Pick the heart again to take it back, or another to change it.", demo: <Post /> },
      { name: "Team set", note: "Any set of reactions: a team's own, four of them.", demo: <Release /> },
      { name: "Disabled", note: "Shows the reactions so far; can't be opened.", demo: <div className="pt-6"><ReactionPicker aria-label="React" defaultValue="like" count={12} disabled /></div> },
    ]} />
  );
}
