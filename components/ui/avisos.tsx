"use client";

import { CheckCircle2, Info, AlertTriangle } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { clsx } from "clsx";

type Tipo = "ok" | "info" | "aviso";
interface Aviso {
  id: number;
  texto: string;
  tipo: Tipo;
}

const Ctx = createContext<(texto: string, tipo?: Tipo) => void>(() => {});

export function ProveedorAvisos({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);

  const avisar = useCallback((texto: string, tipo: Tipo = "ok") => {
    const id = Date.now() + Math.random();
    setAvisos((a) => [...a, { id, texto, tipo }]);
    window.setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), 3200);
  }, []);

  const valor = useMemo(() => avisar, [avisar]);

  return (
    <Ctx.Provider value={valor}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-4 sm:top-auto sm:bottom-6">
        {avisos.map((a) => (
          <div
            key={a.id}
            className={clsx(
              "animar-aparecer pointer-events-auto flex items-center gap-2.5 rounded-full border px-4 py-2.5 text-sm font-medium shadow-lg",
              a.tipo === "ok" && "border-primary/20 bg-primary text-primary-foreground",
              a.tipo === "info" && "border-border bg-card text-foreground",
              a.tipo === "aviso" && "border-warning/30 bg-warning-soft text-warning",
            )}
          >
            {a.tipo === "ok" && <CheckCircle2 className="h-4 w-4" />}
            {a.tipo === "info" && <Info className="h-4 w-4" />}
            {a.tipo === "aviso" && <AlertTriangle className="h-4 w-4" />}
            {a.texto}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useAvisar() {
  return useContext(Ctx);
}
