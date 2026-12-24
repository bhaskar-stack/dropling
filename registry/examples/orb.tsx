"use client";

import { Orb } from "@/dropling/components/orb/orb";

/* one size and material for one agent, everywhere it shows. level takes a function, read every frame, so a mic's level never re-renders the page */
export function VoiceAgent({ state, micLevel }: { state: "listening" | "thinking" | "speaking"; micLevel: () => number }) {
  return <Orb material="spike" name="Assistant" size={160} state={state} level={micLevel} />;
}
