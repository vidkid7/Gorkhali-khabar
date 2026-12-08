"use client";

import { AppAuthProvider } from "@/contexts/AuthContext";
import { ReactNode } from "react";

export function OptionalSessionProvider({ children }: { children: ReactNode }) {
  return (
    <AppAuthProvider>{children}</AppAuthProvider>
  );
}
