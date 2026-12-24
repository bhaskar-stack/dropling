"use client";

import { useRef } from "react";
import { Tick01Icon } from "@hugeicons/core-free-icons";
import { ToastStack, type ToastStackHandle } from "@/dropling/components/toast-stack/toast-stack";

/* one stack for the whole app, near its root. Toasts of the same kind merge into one, which summary words */
export function App() {
  const toasts = useRef<ToastStackHandle>(null);
  const saved = () => toasts.current?.toast({ kind: "saved", title: "Photo saved", icon: Tick01Icon, summary: (n) => `${n} photos saved` });
  return (
    <>
      <button type="button" onClick={saved}>Save photo</button>
      <ToastStack ref={toasts} />
    </>
  );
}
