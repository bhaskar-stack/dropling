"use client";

/* Live demos for Like Button: a post with a lot of likes, comments one like
   away from another digit, a song with no number, and the heart large. */

import { HugeiconsIcon } from "@hugeicons/react";
import { Comment01Icon, NextIcon, PlayIcon, PreviousIcon, Share08Icon } from "@hugeicons/core-free-icons";
import { LikeButton } from "../../../components/like-button/like-button";
import { DemoFrame } from "../_shell/demo-frame";
import { DemoStage } from "../_shell/demo-stage";
import { LISBON } from "./lisbon";

const HARBOUR = LISBON.find((p) => p.file === "harbour")!;

const Aside = ({ icon, children }: { icon: typeof PlayIcon; children?: string }) => (
  <span className="flex items-center gap-1.5 text-sm font-semibold text-muted tabular-nums"><HugeiconsIcon icon={icon} size={22} aria-hidden="true" />{children}</span>
);

function Post() {
  return (
    <DemoFrame heading="Jonas" className="w-[340px] max-w-full">
      {/* eslint-disable-next-line @next/next/no-img-element -- a demo photo at its own size */}
      <img src={`/demos/lisbon/${HARBOUR.file}.webp`} alt={HARBOUR.alt} width={640} height={480} className="h-36 w-full rounded-[10px] object-cover" />
      <p className="text-sm text-fg">First light at the harbour, and nobody up yet.</p>
      <div className="-my-1.5 -ml-1.5 flex items-center gap-4">
        <LikeButton aria-label="Like Jonas’s photo" count={665} />
        <Aside icon={Comment01Icon}>14</Aside>
        <span className="ml-auto"><Aside icon={Share08Icon} /></span>
      </div>
    </DemoFrame>
  );
}

const COMMENTS = [
  { who: "Maya", says: "Which pier is this? I want to go.", likes: 9 },
  { who: "Theo", says: "Cais do Sodré. Get there before six.", likes: 99, mine: true },
  { who: "Ines", says: "Saving this for the summer.", likes: 0 },
];
function Comments() {
  return (
    <DemoFrame heading="Comments" status="3" className="w-[340px] max-w-full">
      <ul className="flex flex-col gap-4">
        {COMMENTS.map((c) => (
          <li key={c.who} className="flex items-center gap-3">
            <p className="min-w-0 flex-1 text-sm text-fg"><span className="block text-xs font-semibold text-muted">{c.who}</span>{c.says}</p>
            <LikeButton aria-label={`Like ${c.who}'s comment`} count={c.likes} defaultLiked={c.mine} size={18} className="flex-none" style={{ width: 66, justifyContent: "flex-start" }} />
          </li>
        ))}
      </ul>
    </DemoFrame>
  );
}

function Song() {
  return (
    <DemoFrame heading="Now playing" status="2:14" className="w-[340px] max-w-full">
      <div className="flex items-center gap-3">
        <span className="size-14 flex-none rounded-[10px] bg-[linear-gradient(140deg,#2f6f73,#8fc1a9_60%,#f0dcae)]" aria-hidden="true" />
        <p className="min-w-0 flex-1 text-sm font-semibold text-fg">Slow Tide<span className="block text-xs font-normal text-muted">The Pale Harbours</span></p>
        <LikeButton aria-label="Like Slow Tide" size={26} />
      </div>
      <div className="flex justify-center gap-7 text-fg" aria-hidden="true">
        {[PreviousIcon, PlayIcon, NextIcon].map((icon, i) => <HugeiconsIcon key={i} icon={icon} size={24} />)}
      </div>
    </DemoFrame>
  );
}

export function Demos() {
  return (
    <DemoStage phone={368} scenes={[
      { name: "Post", demo: <Post /> },
      { name: "Comments", demo: <Comments /> },
      { name: "Song", demo: <Song /> },
      { name: "Large", demo: <div className="grid h-60 place-items-center"><LikeButton aria-label="Like" size={112} count={128} /></div> },
    ]} />
  );
}
