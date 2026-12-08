"use client";

/* A block of code or a command, with a copy button that says it worked. */

import { useEffect, useState } from "react";

export function CodeBlock({ code, label }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1400);
    return () => clearTimeout(id);
  }, [copied]);
  const copy = () => navigator.clipboard?.writeText(code).then(() => setCopied(true), () => {});
  return (
    <div className="group relative rounded-xl border border-line bg-surface">
      {label && <p className="border-b border-line px-4 py-2 font-mono text-xs text-muted">{label}</p>}
      <pre className="overflow-x-auto px-4 py-3 pr-20 font-mono text-[13px] leading-relaxed"><code>{code}</code></pre>
      <button type="button" onClick={copy}
        className="absolute right-2 bottom-2 rounded-md border border-line bg-bg px-2 py-0.5 text-xs text-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-fg">
        <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
      </button>
    </div>
  );
}
