"use client";

import type { ReactNode } from "react";
import { MODO_DEMO } from "@/lib/modo";
import { StoreDemo } from "@/lib/store-demo";
import { StoreSupabase } from "@/lib/store-supabase";

export { useStore } from "@/lib/store-contexto";

export function StoreProvider({ children }: { children: ReactNode }) {
  return MODO_DEMO ? <StoreDemo>{children}</StoreDemo> : <StoreSupabase>{children}</StoreSupabase>;
}
