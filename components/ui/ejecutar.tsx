"use client";

import { useCallback, useState } from "react";
import { useAvisar } from "@/components/ui/avisos";

/** Corre una acción que guarda datos: bloquea los botones mientras tanto y muestra el error si falla. */
export function useEjecutar() {
  const avisar = useAvisar();
  const [ocupado, setOcupado] = useState(false);

  const ejecutar = useCallback(
    async (accion: () => Promise<unknown>) => {
      setOcupado(true);
      try {
        await accion();
      } catch (e) {
        avisar(e instanceof Error ? e.message : "Algo salió mal. Probá de nuevo.", "aviso");
      } finally {
        setOcupado(false);
      }
    },
    [avisar],
  );

  return { ejecutar, ocupado };
}
