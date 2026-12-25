"use client";

import { useState } from "react";
import { LikeButton } from "@/dropling/components/like-button/like-button";

/* count is everyone else's; yours is added to it */
export function PhotoLikes({ others }: { others: number }) {
  const [liked, setLiked] = useState(false);
  return <LikeButton aria-label="Like this photo" count={others} liked={liked} onLikedChange={setLiked} />;
}
