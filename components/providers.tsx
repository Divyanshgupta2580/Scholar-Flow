"use client";

import { Toaster } from "sonner";
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <Toaster
        position="top-right"
        theme="dark"
        toastOptions={{
          style: {
            background: "#17234A",
            color: "#F8FAFF",
            border: "1px solid rgba(148, 163, 184, 0.22)",
          },
          duration: 4000,
        }}
      />
    </>
  );
}
