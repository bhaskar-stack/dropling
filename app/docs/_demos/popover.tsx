"use client";

/* Live demos for Popover, one for each kind: a menu of actions on each file
   in a list (the pick drawn back up into its button), a panel to share a doc
   (a link, Copy, who can see it), and hints on an editor's toolbar (each
   button's name and shortcut, out of it on hover or focus). */

import { useRef, useState } from "react";
import { DeleteItems, type DeleteItemsHandle } from "../../../components/delete-items/delete-items";
import { HugeiconsIcon } from "@hugeicons/react";
import { MoreHorizontalIcon, Copy01Icon, StarIcon, Delete02Icon, Share08Icon, Link01Icon, TextBoldIcon, TextItalicIcon, Undo02Icon, File01Icon, Folder01Icon } from "@hugeicons/core-free-icons";
import { Popover, PopoverHints } from "../../../components/popover/popover";
import { Switch } from "../../../components/switch/switch";
import { DemoStage } from "../_shell/demo-stage";
import { DemoFrame } from "../_shell/demo-frame";

/* a filled star, for a file that's starred: HugeIcons' free star, its own outline filled */
function FilledStar({ size = 14 }: { size?: number }) {
  const d = (StarIcon as unknown as [string, { d?: string }][]).map(([, a]) => a.d).filter(Boolean) as string[];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ color: "var(--gk-color-accent-text)" }}>
      {d.map((p) => <path key={p} d={p} fill="currentColor" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" />)}
    </svg>
  );
}

/* a file list: each row's ⋯ is a menu of what you can do to that file, and Move to opens a submenu of folders.
   A deleted row doesn't just go: it melts, its words running together into goo as it pinches away. */
const START = [
  { name: "Q3 plan.pdf", size: "2.4 MB", folder: "Plans", star: true },
  { name: "Brand kit.zip", size: "41 MB", folder: "Design", star: false },
  { name: "Budget.xlsx", size: "860 KB", folder: "Plans", star: false },
  { name: "Moodboard.png", size: "6.1 MB", folder: "Design", star: true },
  { name: "Kickoff notes.txt", size: "12 KB", folder: "Archive", star: false },
];
const FOLDERS = ["Plans", "Design", "Archive"];
/* a copy's name: "Budget copy.xlsx", then "Budget copy 2.xlsx", and on, never one that's taken */
const copyName = (name: string, taken: string[]) => {
  const dot = name.lastIndexOf("."), stem = (dot > 0 ? name.slice(0, dot) : name).replace(/ copy( \d+)?$/, ""), ext = dot > 0 ? name.slice(dot) : "";
  for (let n = 1; ; n++) { const c = `${stem} copy${n > 1 ? ` ${n}` : ""}${ext}`; if (!taken.includes(c)) return c; }
};

function Files() {
  const [files, setFiles] = useState(START);
  const [said, setSaid] = useState("");
  const rows = useRef<HTMLUListElement>(null);
  /* deleting: a bin buds in at the top right, its lid swings open, the row goes in as goo, the lid shuts and
     the bin goes (Undo is Delete Items' own; here a delete is just a delete) */
  const bin = useRef<DeleteItemsHandle>(null);
  const melt = async (name: string) => {
    const li = rows.current?.querySelector<HTMLElement>(`[data-file="${CSS.escape(name)}"]`);
    const remove = () => setFiles((fs) => fs.filter((f) => f.name !== name));
    if (li && bin.current) await bin.current.swallow([li], "", remove); else remove();
  };
  const act = (name: string, what: "star" | "copy" | "delete" | string) => {
    if (what === "delete") { melt(name); setSaid(""); return; }
    setFiles((fs) => {
      const i = fs.findIndex((f) => f.name === name);
      if (i < 0) return fs;
      if (what === "star") return fs.map((f, j) => (j === i ? { ...f, star: !f.star } : f));
      if (what === "copy") {
        return [...fs.slice(0, i + 1), { ...fs[i], name: copyName(name, fs.map((f) => f.name)), star: false }, ...fs.slice(i + 1)];
      }
      return fs.map((f, j) => (j === i ? { ...f, folder: what } : f));
    });
    setSaid(what === "star" ? "Star changed" : what === "copy" ? "Duplicated" : `Moved to ${what}`);
  };
  return (
    <DemoFrame heading="Files" className="w-96" status={
      // the bin sits at the top right, left of the count: it buds in when something's deleted
      <span className="inline-flex items-baseline gap-2">
        <DeleteItems ref={bin} />
        {said || `${files.length} ${files.length === 1 ? "file" : "files"}`}
      </span>
    }>
      {/* it scrolls once there are more than fit; a menu opens up or down to stay inside it (and the list scrolls
          a little first, if it must). It reaches into the panel's padding at the sides, so a submenu fits beside a menu */}
      <ul ref={rows} className="-mx-3 flex h-[316px] flex-col overflow-y-auto px-3 [scrollbar-width:thin]">
        {files.map((f) => (
          <li key={f.name} data-file={f.name} className="flex shrink-0 items-center gap-3 border-t-[0.5px] border-fg/[0.16] py-3 first:border-t-0 first:pt-0">
            <HugeiconsIcon icon={File01Icon} size={18} strokeWidth={1.6} className="mt-px shrink-0 self-start text-muted" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[13px] font-medium">{f.name}{f.star && <span className="sr-only">, starred</span>}</span>
              <span className="text-[12px] text-muted">{f.size} · {f.folder}</span>
            </span>
            {f.star && <FilledStar />}
            <Popover label={`Actions for ${f.name}`} align="end" width={172}
              trigger={<HugeiconsIcon icon={MoreHorizontalIcon} size={18} strokeWidth={1.8} />}
              items={[
                { label: f.star ? "Unstar" : "Star", icon: StarIcon, onSelect: () => act(f.name, "star") },
                { label: "Duplicate", icon: Copy01Icon, onSelect: () => act(f.name, "copy") },
                { label: "Move to", icon: Folder01Icon, items: FOLDERS.map((d) => ({ label: d, checked: d === f.folder, onSelect: d === f.folder ? undefined : () => act(f.name, d) })) },
                { label: "Delete", icon: Delete02Icon, tone: "danger", onSelect: () => act(f.name, "delete") },
              ]} />
          </li>
        ))}
        {!files.length && <li className="text-[13px] text-muted">No files left.</li>}
      </ul>
    </DemoFrame>
  );
}

/* sharing a doc: a panel, not a menu; a link to copy, and who can open it */
function Share() {
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(true);
  return (
    <DemoFrame heading="Q3 plan" status={open ? "Anyone with the link" : "Only you"} className="w-96">
      <div className="flex h-[316px] flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-2" aria-hidden="true">
            <span className="h-3 w-40 rounded bg-fg/10" />
            <span className="h-2 w-28 rounded bg-fg/5" />
          </div>
          <Popover align="end" width={288} panelLabel="Share Q3 plan" onOpenChange={(o) => { if (!o) setCopied(false); }}
            trigger={<><HugeiconsIcon icon={Share08Icon} size={16} strokeWidth={1.7} />Share</>}>
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2 rounded-lg bg-fg/5 py-1.5 pr-1.5 pl-2.5">
                <HugeiconsIcon icon={Link01Icon} size={16} strokeWidth={1.7} className="shrink-0 text-muted" />
                <span className="min-w-0 flex-1 truncate text-[13px] text-muted">goo.kit/d/q3-plan-8f2a</span>
                <button type="button" onClick={() => setCopied(true)}
                  className="cursor-pointer rounded-md px-2 py-1 text-[12px] font-semibold outline-none hover:bg-fg/5 focus-visible:bg-fg/10" style={{ color: "var(--gk-color-accent-text)" }}>
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <label className="flex items-center justify-between gap-3 text-[13px]">
                <span className="flex flex-col"><span>Anyone with the link</span><span className="text-[12px] text-muted">{open ? "Can view" : "Off: only you"}</span></span>
                <Switch checked={open} onCheckedChange={setOpen} size="sm" aria-label="Anyone with the link can view" />
              </label>
            </div>
          </Popover>
        </div>
      </div>
    </DemoFrame>
  );
}

/* an editor's toolbar: icons only, so one hint says what each is, and its shortcut; it slides from button to
   button as you move along, rather than going back in and coming out again */
const TOOLS = [
  { key: "bold", label: "Bold", keys: "⌘B", icon: TextBoldIcon },
  { key: "italic", label: "Italic", keys: "⌘I", icon: TextItalicIcon },
  { key: "link", label: "Link", keys: "⌘K", icon: Link01Icon },
  { key: "undo", label: "Undo", keys: "⌘Z", icon: Undo02Icon },
] as const;

function Toolbar() {
  const [on, setOn] = useState<Record<string, boolean>>({ bold: true });
  const toggles = (k: string) => k === "bold" || k === "italic";
  return (
    <DemoFrame heading="Editor" status={[on.bold && "Bold", on.italic && "Italic"].filter(Boolean).join(" · ") || "Plain"} className="w-96">
      <div className="flex h-[316px] flex-col justify-between gap-4">
        <p className="text-[14px] leading-relaxed" style={{ fontWeight: on.bold ? 600 : 400, fontStyle: on.italic ? "italic" : "normal" }}>
          Point along the toolbar, or Tab through it: one hint comes out and slides from button to button.
        </p>
        <PopoverHints role="toolbar" aria-label="Formatting" side="top" className="gap-1 self-end"
          hints={TOOLS.map((t) => <span key={t.key} className="flex items-center gap-2">{t.label}<kbd className="font-mono text-[11px] text-muted">{t.keys}</kbd></span>)}>
          {TOOLS.map((t) => (
            <button key={t.key} type="button" aria-label={t.label} aria-pressed={toggles(t.key) ? !!on[t.key] : undefined}
              onClick={toggles(t.key) ? () => setOn((o) => ({ ...o, [t.key]: !o[t.key] })) : undefined}
              className="grid size-9 cursor-pointer place-items-center rounded-xl outline-none hover:bg-fg/5 focus-visible:bg-fg/10 aria-pressed:text-[color:var(--gk-color-accent-text)]">
              <HugeiconsIcon icon={t.icon} size={18} strokeWidth={1.7} />
            </button>
          ))}
        </PopoverHints>
      </div>
    </DemoFrame>
  );
}

export function Hero() {
  return <Files />;
}

export function Demos() {
  return (
    <DemoStage
      tall
      scenes={[
        { name: "Files", note: "A menu: each file's ⋯ grows a menu out of it, joined by a stem, its items budding in. Move to opens a submenu of folders, out from behind the menu's edge on a bridge of goo. Pick one and the ink is drawn back up into the button; Delete melts the row away.", demo: <Files /> },
        { name: "Share", note: "A panel, not a menu: a link to copy and who can open it. Focus goes into it; Escape, a press outside or Tab past the end takes it back.", demo: <Share /> },
        { name: "Toolbar", note: "Hints (PopoverHints): one hint for the toolbar, out of the button you point at or Tab to. Move along and it slides across on a stretching neck, its words changing on the way; leave and it goes back in. Escape puts it away.", demo: <Toolbar /> },
      ]}
    />
  );
}
