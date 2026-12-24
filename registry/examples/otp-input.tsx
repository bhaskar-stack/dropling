"use client";

import { useState } from "react";
import { OtpInput } from "@/dropling/components/otp-input/otp-input";

export function Verify({ check }: { check: (code: string) => Promise<boolean> }) {
  const [status, setStatus] = useState<"typing" | "checking" | "valid" | "invalid">("typing");
  return (
    <OtpInput
      aria-label="6-digit code"
      onValueChange={() => setStatus("typing")}
      onComplete={async (code) => {
        setStatus("checking");
        setStatus((await check(code)) ? "valid" : "invalid");
      }}
      checking={status === "checking"}
      valid={status === "valid"}
      invalid={status === "invalid"}
      invalidLabel="That code didn't match"
    />
  );
}
