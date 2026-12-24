"use client";

import { useState } from "react";
import { SwipeToConfirm } from "@/dropling/components/swipe-to-confirm/swipe-to-confirm";

export function PlaceOrder({ onOrder }: { onOrder: () => void }) {
  const [placed, setPlaced] = useState(false);
  return (
    <SwipeToConfirm
      label="Swipe to order"
      confirmedLabel="Order placed"
      confirmed={placed}
      onConfirm={() => { setPlaced(true); onOrder(); }}
    />
  );
}
