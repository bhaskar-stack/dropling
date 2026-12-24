"use client";

import { useState } from "react";
import { ReactionPicker } from "@/dropling/components/reaction-picker/reaction-picker";

/* count is everyone else's; yours is added to it */
export function PostReactions({ others }: { others: number }) {
  const [mine, setMine] = useState<string | null>(null);
  return <ReactionPicker count={others} value={mine} onValueChange={setMine} />;
}
