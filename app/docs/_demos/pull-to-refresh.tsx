"use client";

/* Live demos for Pull to Refresh: a feed where new posts pile up while you
   read and wait in a pill, an inbox you pull to check, and an offline list
   where the pull fails until you reconnect. Pull with a finger, drag down
   with the mouse, scroll up past the top on a trackpad, or focus the list at
   the top and press Up. */

import { useEffect, useRef, useState } from "react";
import { PullToRefresh, PullToRefreshItem } from "../../../components/pull-to-refresh/pull-to-refresh";
import { DemoStage } from "../_shell/demo-stage";
import { DemoFrame } from "../_shell/demo-frame";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* the list runs right up to the panel's top edge, so new things come out of the line where the card's header meets it */
const EDGE = "-mx-4 -mt-4 rounded-t-[15px]";

type Row = { id: number; who: string; text: string };

function Rows({ rows }: { rows: Row[] }) {
  return (
    <ul className="flex flex-col">
      {rows.map((m) => (
        <PullToRefreshItem key={m.id} className="flex flex-col gap-0.5 border-b border-[color:var(--gk-color-line)] px-4 py-2.5 last:border-0">
          <span className="text-sm font-medium">{m.who}</span>
          <span className="text-[13px] text-muted">{m.text}</span>
        </PullToRefreshItem>
      ))}
    </ul>
  );
}


let nextId = 100;
const row = (who: string, text: string): Row => ({ id: nextId++, who, text });

/* a feed: new posts pile up while you read, and wait in the pill until you take them */
const POSTS = [
  ["Ana", "Shipped the new onboarding today"], ["Kofi", "Anyone else at the meetup tonight?"], ["Lena", "Hot take: tabs over spaces"],
  ["Ravi", "Wrote up how we cut build times in half"], ["Mei", "The light this morning was unreal"], ["Tom", "Hiring two designers, DMs open"],
] as const;

function Feed() {
  const [rows, setRows] = useState<Row[]>(() => [row("Sam", "Notes from today's review"), row("Jo", "Coffee at 3?"), row("Weekly", "Five stories you missed")]);
  const [queue, setQueue] = useState<Row[]>([]);
  const made = useRef(0);
  useEffect(() => {
    // a new post every few seconds, up to four waiting
    const t = setInterval(() => {
      setQueue((q) => {
        if (q.length >= 4) return q;
        const [who, text] = POSTS[made.current++ % POSTS.length];
        return [...q, row(who, text)];
      });
    }, 2600);
    return () => clearInterval(t);
  }, []);
  const take = useRef(queue);
  useEffect(() => { take.current = queue; }, [queue]);
  const refresh = async () => {
    // what's waiting is already here: pour it in, newest on top
    const q = take.current;
    setQueue([]);
    setRows((r) => [...[...q].reverse(), ...r]);
  };
  return (
    <DemoFrame heading="Following" status={queue.length ? `${queue.length} waiting` : "Up to date"} className="w-80">
      <PullToRefresh label="Posts" waiting={queue.length} pillLabel={(n) => `${n} new post${n === 1 ? "" : "s"}`} onRefresh={refresh} className={`${EDGE} h-60`}>
        <Rows rows={rows} />
      </PullToRefresh>
    </DemoFrame>
  );
}

/* an inbox: nothing waits, so a pull goes and checks; sometimes there's nothing new */
const MAIL = [["Ledger", "Invoice #4821 is due in 14 days"], ["Parcel", "Your order has shipped"], ["Mira", "Team lunch on Friday?"]] as const;
const ARRIVALS = [[["Bank", "Your statement is ready"]], [], [["Ana", "Photos from the weekend"], ["Jo", "Can you look at the deck?"]]] as const;

function Inbox() {
  const [rows, setRows] = useState<Row[]>(() => MAIL.map(([w, t]) => row(w, t)));
  const [checks, setChecks] = useState(0);
  const n = useRef(0);
  const refresh = async () => {
    await wait(1200);
    const got = ARRIVALS[n.current++ % ARRIVALS.length].map(([w, t]) => row(w, t));
    setChecks((c) => c + 1);
    setRows((r) => [...got, ...r]);
  };
  return (
    <DemoFrame heading="Inbox" status={checks ? `Checked ${checks}×` : "Pull to check"} className="w-80">
      <PullToRefresh label="Messages" onRefresh={refresh} className={`${EDGE} h-60`}
        labels={{ done: (k) => (k ? `${k} new message${k === 1 ? "" : "s"}` : "No new mail") }}>
        <Rows rows={rows} />
      </PullToRefresh>
    </DemoFrame>
  );
}

/* offline: the pull fails and the drop shakes its head; the connection comes back on the third try */
function Offline() {
  const [tries, setTries] = useState(0);
  const [rows, setRows] = useState<Row[]>(() => [row("Saved", "Trail map, Serra da Estrela"), row("Saved", "Packing list"), row("Saved", "Hostel booking")]);
  const count = useRef(0);
  const refresh = async () => {
    await wait(1000);
    const n = ++count.current;
    setTries(n);
    if (n % 3 !== 0) throw new Error("offline");
    setRows((r) => [row("Weather", "Rain clearing by noon"), ...r]);
  };
  return (
    <DemoFrame heading="Trip" status={tries % 3 === 0 && tries ? "Back online" : tries ? `Offline · tried ${tries % 3}×` : "Offline"} className="w-80">
      <PullToRefresh label="Trip notes" onRefresh={refresh} className={`${EDGE} h-60`}
        labels={{ failed: "Couldn't refresh: you're offline" }}>
        <Rows rows={rows} />
      </PullToRefresh>
    </DemoFrame>
  );
}

export function Hero() {
  return <Feed />;
}

export function Demos() {
  return (
    <DemoStage
      scenes={[
        { name: "Feed", note: "New posts pile up while you read and wait in a pill hanging from the top edge. Tap it, or pull it down, and it pours them in: each new row grows out of a bud of its goo.", demo: <Feed /> },
        { name: "Inbox", note: "Nothing waiting, so a pull goes and checks: the drop stretches out of the edge, hangs while it looks, then pours into what came back, or goes back in when there's nothing new.", demo: <Inbox /> },
        { name: "Offline", note: "The pull fails: the drop shakes its head before the edge takes it back, and the page says why. Try again: the third pull gets through and brings the weather in.", demo: <Offline /> },
      ]}
    />
  );
}
