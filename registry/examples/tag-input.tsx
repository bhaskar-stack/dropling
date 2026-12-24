"use client";

import { useState } from "react";
import { TagInput } from "@/dropling/components/tag-input/tag-input";

export function Skills() {
  const [tags, setTags] = useState(["Prototyping"]);
  return <TagInput aria-label="Skills" placeholder="Add a skill" max={5} value={tags} onValueChange={setTags} />;
}
