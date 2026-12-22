"use client";

import { useEffect } from "react";
import { clsx } from "clsx";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { diasDeSemana, fechaCorta, lunesDe, nombreDiaCorto, numeroDia, rangoSemana, sumarDias } from "@/lib/fechas";
import { useStore } from "@/lib/store";

// Pestañas de días con contador y navegación por semana. Lo usan los paneles de pedidos.

export function SelectorDia({
  fecha,
  onCambiar,
  contador,
}: {
  fecha: string;
  onCambiar: (f: string) => void;
  contador: (f: string) => number;
}) {
  const { estado, acciones } = useStore();
  const lunes = lunesDe(fecha);
  useEffect(() => {
    acciones.asegurarDesde(lunes).catch(console.error);
  }, [acciones, lunes]);
  const dias = diasDeSemana(lunes, estado.configuracion.diasServicio);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onCambiar(sumarDias(fecha, -7))}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card hover:bg-muted-soft"
          aria-label="Semana anterior"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <p className="text-sm font-medium text-muted">Semana del {rangoSemana(lunes, estado.configuracion.diasServicio)}</p>
        <button
          type="button"
          onClick={() => onCambiar(sumarDias(fecha, 7))}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card hover:bg-muted-soft"
          aria-label="Semana siguiente"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      <div className="sin-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {dias.map((d) => {
          const sel = d === fecha;
          const n = contador(d);
          return (
            <button
              key={d}
              type="button"
              onClick={() => onCambiar(d)}
              className={clsx(
                "flex h-12 shrink-0 items-center gap-2.5 rounded-[10px] border px-4 text-[15px] font-medium transition-colors",
                sel ? "border-primary bg-primary text-white" : "border-border bg-card hover:bg-muted-soft",
              )}
              title={fechaCorta(d)}
            >
              <span>
                {nombreDiaCorto(d)} {numeroDia(d)}
              </span>
              <span
                className={clsx(
                  "flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-semibold",
                  sel ? "bg-white/20 text-white" : n > 0 ? "bg-sage-soft text-primary" : "bg-muted-soft text-muted",
                )}
              >
                {n}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
