"use client";

import { useState } from "react";
import { Campo, Entrada } from "@/components/ui/campos";
import { leerPesos, pesos } from "@/lib/consultas";

// Campo de dinero. Acepta puntos de miles y coma decimal, y muestra cómo se entendió el monto
// para que "1.500" no termine siendo un peso con cincuenta.

export function CampoPesos({
  etiqueta,
  ayuda,
  inicial,
  onCambio,
  placeholder,
}: {
  etiqueta: string;
  ayuda?: string;
  inicial?: number;
  /** undefined = vacío; null = lo escrito no es un monto válido. */
  onCambio: (monto: number | undefined | null) => void;
  placeholder?: string;
}) {
  const [texto, setTexto] = useState(inicial === undefined ? "" : inicial.toLocaleString("es-AR", { maximumFractionDigits: 2 }));
  const monto = leerPesos(texto);
  const vacio = texto.trim() === "";

  return (
    <Campo
      etiqueta={etiqueta}
      ayuda={
        vacio ? (
          ayuda
        ) : monto === undefined ? (
          <span className="text-danger">Escribilo así: 1.250.000 o 1250000,50</span>
        ) : (
          <span className="font-medium text-primary">{pesos(monto)}</span>
        )
      }
    >
      <Entrada
        value={texto}
        inputMode="decimal"
        placeholder={placeholder}
        onChange={(e) => {
          const t = e.target.value;
          setTexto(t);
          onCambio(t.trim() === "" ? undefined : (leerPesos(t) ?? null));
        }}
      />
    </Campo>
  );
}
