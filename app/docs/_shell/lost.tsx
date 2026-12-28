"use client";

/* What's shown where there's no page: our empty state, with company. A Blob is made from a name, and here the name is the
   address, so every wrong one has a Blob of its own and always the same one. It starts as any Blob, and grows into that
   one as you arrive. A component's name with a slip in it gets the component offered instead. */

import { SiteLink } from "./site-link";
import { useSyncExternalStore } from "react";
import { Blob } from "../../../components/blob/blob";
import { nearest } from "./nearest";
import "./lost.css";

const still = () => () => {};
function where() {
  const { pathname } = window.location;
  try { return decodeURIComponent(pathname); } catch { return pathname; }
}

export function Lost({ pages }: { pages: { slug: string; title: string }[] }) {
  /* the page is made before anyone asks for it, so the address is only known in the browser */
  const path = useSyncExternalStore(still, where, () => "");
  const meant = path ? nearest(path, pages) : undefined;
  return (
    <div className="lost">
      <Blob seed={path || "nowhere"} size={208} />
      <h1 className="lost-title">There’s no page here</h1>
      <p className="lost-line">
        {meant ? <>Did you mean {meant.title}?</> : path ? <>But <span className="lost-path">{path.length > 42 ? `${path.slice(0, 40)}…` : path}</span> has its own Blob. Every wrong address does.</> : "But every wrong address has its own Blob."}
      </p>
      {meant ? <SiteLink className="lost-go" href={`/docs/${meant.slug}`}>Go to {meant.title}</SiteLink> : <SiteLink className="lost-go" href="/overview">See the components</SiteLink>}
    </div>
  );
}
