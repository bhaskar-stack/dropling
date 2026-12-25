"use client";

import { useRef, type CSSProperties } from "react";
import { ColourSwatches } from "@/dropling/components/colour-swatches/colour-swatches";

const COLOURS = [
  { value: "sand", label: "Sand", color: "#d8c3a5" },
  { value: "moss", label: "Moss", color: "#6b7f5c" },
  { value: "ink", label: "Ink", color: "#2a2f45" },
];

export function MugColour() {
  const mug = useRef<HTMLDivElement>(null);
  return (
    <>
      {/* pourInto is optional: a ref, or a function returning several elements. With this class the element is painted for you: say what colour it starts, and each pick floods in */}
      <div ref={mug} className="dl-colour-swatches-target" style={{ width: 120, height: 120, borderRadius: 16, "--dl-colour-swatches-from": "#d8c3a5" } as CSSProperties} />
      <ColourSwatches aria-label="Mug colour" options={COLOURS} defaultValue="sand" pourInto={mug} />
    </>
  );
}
