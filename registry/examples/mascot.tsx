import { Mascot } from "@/dropling/components/mascot/mascot";

export function ChatHeader({ status }: { status: "ready" | "streaming" | "failed" }) {
  return <Mascot name="Pip" size={56} state={status === "streaming" ? "thinking" : status === "failed" ? "error" : "idle"} />;
}
