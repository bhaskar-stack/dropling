"use client";

import { useRef, useState } from "react";
import { DeleteItems, flip, type DeleteItemsHandle } from "@/dropling/components/delete-items/delete-items";

const MEMOS = [{ id: "m1", name: "Standup" }, { id: "m2", name: "Song idea" }, { id: "m3", name: "Groceries" }];

export function Memos() {
  const [memos, setMemos] = useState(MEMOS);
  const list = useRef<HTMLUListElement>(null);
  const bin = useRef<DeleteItemsHandle>(null);
  const gone = useRef<{ memo: (typeof MEMOS)[number]; at: number } | null>(null);
  const row = (id: string) => list.current!.querySelector<HTMLElement>(`[data-id="${id}"]`)!;

  /* take it out of the list in the last argument, which runs once the row has gone in, not before */
  const remove = (memo: (typeof MEMOS)[number], at: number) => {
    gone.current = { memo, at };
    void bin.current?.swallow([row(memo.id)], `${memo.name} deleted`, () => setMemos((all) => all.filter((m) => m.id !== memo.id)));
  };
  /* put it back in the list first, then pour it out into its place */
  const undo = () => {
    if (!gone.current) return;
    const { memo, at } = gone.current;
    flip([list.current], () => setMemos((all) => all.toSpliced(at, 0, memo)));
    void bin.current?.release([row(memo.id)]);
  };

  return (
    <>
      <DeleteItems ref={bin} onUndo={undo} />
      <ul ref={list}>
        {memos.map((m, i) => (
          <li key={m.id} data-id={m.id}>
            {m.name} <button type="button" aria-label={`Delete ${m.name}`} onClick={() => remove(m, i)}>Delete</button>
          </li>
        ))}
      </ul>
    </>
  );
}
