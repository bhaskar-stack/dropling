"use client";

import { useState } from "react";
import { Switch } from "@/dropling/components/switch/switch";

export function Wifi() {
  const [on, setOn] = useState(true);
  return (
    <label>
      Wi-Fi <Switch checked={on} onCheckedChange={setOn} />
    </label>
  );
}
