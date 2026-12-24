"use client";

import { Calendar03Icon, Image01Icon, Note01Icon } from "@hugeicons/core-free-icons";
import { ActionButton } from "@/dropling/components/action-button/action-button";

export function NewButton({ onCreate }: { onCreate: (kind: "note" | "photo" | "event") => void }) {
  return (
    <ActionButton
      label="Create"
      actions={[
        { label: "Note", icon: Note01Icon, onSelect: () => onCreate("note") },
        { label: "Photo", icon: Image01Icon, onSelect: () => onCreate("photo") },
        { label: "Event", icon: Calendar03Icon, onSelect: () => onCreate("event") },
      ]}
    />
  );
}
