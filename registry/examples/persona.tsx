import { Persona } from "@/dropling/components/persona/persona";

export function VoiceScreen({ state, level }: { state: "idle" | "listening" | "thinking" | "speaking"; level: number }) {
  return <Persona name="Pip" size={280} state={state} level={level} announce />;
}
