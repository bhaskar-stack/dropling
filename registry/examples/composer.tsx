"use client";

import { File01Icon, Image01Icon } from "@hugeicons/core-free-icons";
import { Composer, ComposerFiles, ComposerPhotos } from "@/dropling/components/composer/composer";

export function MessageBox({ onSend }: { onSend: (text: string, attached: string[]) => void }) {
  return (
    <Composer
      placeholder="Message Ana"
      onSend={({ text, attachments }) => onSend(text, attachments.map((a) => a.id))}
      kinds={[
        {
          label: "Photos",
          icon: Image01Icon,
          tray: (t) => <ComposerPhotos {...t} photos={[{ id: "p1", label: "Harbour", thumb: <img src="/harbour.jpg" alt="" /> }]} />,
        },
        {
          label: "Files",
          icon: File01Icon,
          tray: (t) => <ComposerFiles {...t} files={[{ id: "f1", name: "Lease.pdf", meta: "240 KB", type: "PDF", tint: "#c2410c" }]} />,
        },
      ]}
    />
  );
}
