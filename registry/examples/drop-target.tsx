"use client";

import { useState } from "react";
import { DropTarget } from "@/dropling/components/drop-target/drop-target";

const FILES = [
  { id: "lease", name: "Lease.pdf", label: "Lease.pdf" },
  { id: "harbour", name: "Harbour.jpg", label: "Harbour.jpg" },
];

export function Sorter() {
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const count = (folder: string) => Object.values(placed).filter((f) => f === folder).length;
  return (
    <DropTarget
      aria-label="Sort your files"
      items={FILES.filter((f) => !placed[f.id])}
      targets={[
        { id: "home", label: "Home", count: count("home") },
        { id: "photos", label: "Photos", count: count("photos") },
      ]}
      onDrop={(item, target) => setPlaced((all) => ({ ...all, [item]: target }))}
    />
  );
}
