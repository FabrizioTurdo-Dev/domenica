"use client";

import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { clsx } from "clsx";

// Diálogo simple: en escritorio es un modal centrado; en el celular sube desde abajo.

export function Dialogo({
  abierto,
  onCerrar,
  titulo,
  descripcion,
  children,
  pie,
  ancho = "md",
}: {
  abierto: boolean;
  onCerrar: () => void;
  titulo: ReactNode;
  descripcion?: ReactNode;
  children?: ReactNode;
  pie?: ReactNode;
  ancho?: "sm" | "md" | "lg";
}) {
  useEffect(() => {
    if (!abierto) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [abierto, onCerrar]);

  if (!abierto) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-foreground/40 backdrop-blur-[2px]" onClick={onCerrar} />
      <div
        className={clsx(
          "relative flex max-h-[92dvh] w-full flex-col rounded-t-[16px] bg-card shadow-xl animar-subir sm:rounded-[16px] sm:animar-aparecer",
          ancho === "sm" && "sm:max-w-md",
          ancho === "md" && "sm:max-w-xl",
          ancho === "lg" && "sm:max-w-3xl",
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div>
            <h2 className="font-titulo text-xl font-bold">{titulo}</h2>
            {descripcion && <p className="mt-0.5 text-sm text-muted">{descripcion}</p>}
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="-m-2 rounded-full p-2 text-muted hover:bg-muted-soft hover:text-foreground"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="scroll-fino flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {pie && <div className="flex flex-wrap justify-end gap-2 border-t border-border px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{pie}</div>}
      </div>
    </div>
  );
}
