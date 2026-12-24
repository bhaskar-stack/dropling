"use client";

import { useState } from "react";
import { Rating } from "@/dropling/components/rating/rating";

export function RateStay() {
  const [stars, setStars] = useState(0);
  return <Rating aria-label="Rate your stay" value={stars} onValueChange={setStars} clearable />;
}
