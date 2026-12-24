"use client";

import { useState } from "react";
import { PullToRefresh, PullToRefreshItem } from "@/dropling/components/pull-to-refresh/pull-to-refresh";

/* onRefresh returns a promise: the goo waits for it, then pours in the rows that are new. Each row needs a steady key */
export function Inbox({ load }: { load: () => Promise<{ id: string; subject: string }[]> }) {
  const [mail, setMail] = useState([{ id: "1", subject: "Dinner on Friday?" }]);
  return (
    <PullToRefresh label="Inbox" style={{ height: 420 }} onRefresh={async () => setMail(await load())}>
      <ul>{mail.map((m) => <PullToRefreshItem key={m.id}>{m.subject}</PullToRefreshItem>)}</ul>
    </PullToRefresh>
  );
}
