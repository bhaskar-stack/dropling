"use client";

import { useState } from "react";
import { PaginationDots } from "@/dropling/components/pagination-dots/pagination-dots";

const TIPS = ["Swipe a memo to delete it", "Hold a row to move it", "Pull down to refresh"];

/* pages count from 0 */
export function Tour() {
  const [page, setPage] = useState(0);
  return (
    <>
      <p>{TIPS[page]}</p>
      <PaginationDots aria-label="Tour" count={TIPS.length} value={page} onValueChange={setPage} />
    </>
  );
}
