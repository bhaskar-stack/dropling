"use client";

/* Every link to another page of the site. The next page is fetched as you point at its link, tab to it or put a finger on
   it, so it's usually there by the time you let go. Left alone, a link fetches its page just for being on screen, and with
   the sidebar full of them that was nearly half of everything a visit asked for. */

import Link from "next/link";
import { useState, type ComponentProps } from "react";

export function SiteLink({ onPointerEnter, onFocus, ...rest }: Omit<ComponentProps<typeof Link>, "prefetch">) {
  const [meant, setMeant] = useState(false);
  return (
    <Link {...rest} prefetch={meant ? null : false}
      onPointerEnter={(e) => { setMeant(true); onPointerEnter?.(e); }}
      onFocus={(e) => { setMeant(true); onFocus?.(e); }} />
  );
}
