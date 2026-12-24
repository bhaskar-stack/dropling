"use client";

import { useState } from "react";
import { PasswordField } from "@/dropling/components/password-field/password-field";

export function NewPassword() {
  const [password, setPassword] = useState("");
  return <PasswordField aria-label="New password" name="password" value={password} onValueChange={setPassword} />;
}

/* signing in: no strength to show */
export function CurrentPassword() {
  return <PasswordField aria-label="Password" name="password" autoComplete="current-password" meter={false} />;
}
