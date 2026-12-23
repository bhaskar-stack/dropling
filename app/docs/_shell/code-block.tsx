"use client";

/* A block of code, with a copy button that says it worked. */

import { useEffect, useState } from "react";
import { Copy01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import "./get.css";

export function CopyButton({ code, what }: { code: string; what: string }) {
  const [copied, setCopied] = useState("");
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(""), 1400);
    return () => clearTimeout(id);
  }, [copied]);
  const done = copied === code;
  return (
    <>
      <button type="button" className="copy-button" aria-label={`Copy ${what}`} onClick={() => navigator.clipboard?.writeText(code).then(() => setCopied(code), () => {})}><HugeiconsIcon icon={done ? Tick02Icon : Copy01Icon} size={16} strokeWidth={1.8} aria-hidden /></button>
      <span className="sr-only" role="status">{done ? "Copied" : ""}</span>
    </>
  );
}

export function CodeBlock({ code, label }: { code: string; label: string }) {
  return (
    <div className="relative rounded-[10px] border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line py-1 pr-1.5 pl-4"><p className="font-mono text-xs text-muted">{label}</p><CopyButton code={code} what={label} /></div>
      <pre tabIndex={0} aria-label={label} className="overflow-x-auto rounded-b-[10px] px-4 py-3 font-mono text-[12.5px] leading-relaxed focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fg"><code>{code}</code></pre>
    </div>
  );
}
