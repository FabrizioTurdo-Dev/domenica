"use client";

import { useState } from "react";
import { Clock, RotateCcw } from "lucide-react";
import { Boton } from "@/components/ui/boton";
import { Campo, Entrada } from "@/components/ui/campos";
import { useStore } from "@/lib/store";
import { aISO, horaCorta } from "@/lib/fechas";

// Control de demo: permite "mover el reloj" para mostrar cómo se cierran y abren los días.
// No existe en la versión real; se usa solo para presentar la plataforma.

export function RelojDemo({ compacto = false }: { compacto?: boolean }) {
  const { estado, ahora, demo } = useStore();
  const [fechaEditada, setFecha] = useState<string | null>(null);
  const [horaEditada, setHora] = useState<string | null>(null);
  const fecha = fechaEditada ?? aISO(ahora);
  const hora = horaEditada ?? horaCorta(ahora);

  const aplicar = () => {
    const [h, m] = hora.split(":").map(Number);
    const [y, mo, d] = fecha.split("-").map(Number);
    const nueva = new Date(y, mo - 1, d, h || 0, m || 0, 0, 0);
    demo?.simularAhora(nueva.toISOString());
  };

  const volver = () => {
    demo?.simularAhora(null);
    setFecha(null);
    setHora(null);
  };

  if (!demo) return null;

  return (
    <div className={compacto ? "" : "rounded-[12px] border border-dashed border-wood/50 bg-wood-soft/60 p-4"}>
      <div className="flex items-center gap-2 text-sm font-medium text-wood">
        <Clock className="h-4 w-4" />
        Reloj de la demo
        {estado.ahoraSimulada && <span className="rounded-full bg-wood px-2 py-0.5 text-[11px] text-white">simulado</span>}
      </div>
      <p className="mt-1 text-xs text-muted">
        Movelo para ver cómo cambian los días abiertos y cerrados. Hoy para la app: <strong className="text-foreground">{aISO(ahora)} {horaCorta(ahora)}</strong>.
      </p>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <Campo etiqueta="Fecha" className="w-40">
          <Entrada type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="h-10" />
        </Campo>
        <Campo etiqueta="Hora" className="w-28">
          <Entrada type="time" value={hora} onChange={(e) => setHora(e.target.value)} className="h-10" />
        </Campo>
        <Boton tamano="sm" variante="secundario" onClick={aplicar} className="h-10">
          Aplicar
        </Boton>
        {estado.ahoraSimulada && (
          <Boton tamano="sm" variante="fantasma" onClick={volver} className="h-10">
            <RotateCcw className="h-4 w-4" /> Hora real
          </Boton>
        )}
      </div>
    </div>
  );
}
