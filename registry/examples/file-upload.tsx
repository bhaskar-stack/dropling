"use client";

import { useState } from "react";
import { FileUpload, type FileUploadItem } from "@/dropling/components/file-upload/file-upload";

/* it shows the files and their progress; the uploading is yours. Set progress (0 to 1) as each one goes, or error if it fails */
export function Receipts({ upload }: { upload: (file: File, onProgress: (p: number) => void) => Promise<void> }) {
  const [files, setFiles] = useState<FileUploadItem[]>([]);
  const change = (id: string, to: Partial<FileUploadItem>) => setFiles((all) => all.map((f) => (f.id === id ? { ...f, ...to } : f)));

  const add = (picked: File[]) => picked.forEach((file) => {
    const id = crypto.randomUUID();
    setFiles((all) => [{ id, name: file.name, size: file.size, type: file.type, progress: 0 }, ...all]);
    upload(file, (progress) => change(id, { progress })).then(() => change(id, { progress: 1 }), () => change(id, { error: "Didn't upload" }));
  });

  return (
    <FileUpload
      files={files}
      accept="image/*,.pdf"
      hint="Images or PDF"
      onFilesAdded={add}
      onRemove={(id) => setFiles((all) => all.filter((f) => f.id !== id))}
    />
  );
}
