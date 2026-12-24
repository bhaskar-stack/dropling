"use client";

import { Copy01Icon, Delete02Icon, Share01Icon } from "@hugeicons/core-free-icons";
import { Popover, PopoverHints } from "@/dropling/components/popover/popover";

/* a menu */
export function MemoMenu({ onDelete }: { onDelete: () => void }) {
  return (
    <Popover
      trigger="More"
      items={[
        { label: "Copy link", icon: Copy01Icon },
        { label: "Share", icon: Share01Icon, items: [{ label: "Ana" }, { label: "Tom" }] },
        { label: "Delete", icon: Delete02Icon, tone: "danger", onSelect: onDelete },
      ]}
    />
  );
}

/* a panel of your own */
export function Details() {
  return <Popover trigger="Details" panelLabel="Flight details" width={240}><p>Gate 14, boarding at 9:20</p></Popover>;
}

/* one hint that slides between a row of buttons: one hint for each, in order */
export function Toolbar() {
  return (
    <PopoverHints role="toolbar" aria-label="Format" hints={["Bold", "Italic"]}>
      <button type="button" aria-label="Bold">B</button>
      <button type="button" aria-label="Italic">I</button>
    </PopoverHints>
  );
}
