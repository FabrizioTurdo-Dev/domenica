"use client";

import { useState } from "react";
import { Sello } from "@/components/marca/logo";
import { useAvisar } from "@/components/ui/avisos";
import { Boton } from "@/components/ui/boton";
import { Campo, Entrada } from "@/components/ui/campos";
import { useEjecutar } from "@/components/ui/ejecutar";
import { useStore } from "@/lib/store";

const MINIMO = 8;

/** Formulario de cambio de clave. En el primer ingreso no pide la actual: recién la usó para entrar. */
export function FormularioClave({ pideActual, onListo }: { pideActual: boolean; onListo?: () => void }) {
  const { acciones } = useStore();
  const avisar = useAvisar();
  const { ejecutar, ocupado } = useEjecutar();
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [repetida, setRepetida] = useState("");

  const problema =
    nueva && nueva.length < MINIMO ? `Tiene que tener al menos ${MINIMO} caracteres.` : repetida && nueva !== repetida ? "Las claves no coinciden." : null;
  const lista = nueva.length >= MINIMO && nueva === repetida && (!pideActual || actual.length > 0);

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!lista || ocupado) return;
        void ejecutar(async () => {
          await acciones.cambiarClave(pideActual ? actual : null, nueva);
          avisar("Clave actualizada");
          onListo?.();
        });
      }}
    >
      {pideActual && (
        <Campo etiqueta="Clave actual">
          <Entrada type="password" autoComplete="current-password" value={actual} onChange={(e) => setActual(e.target.value)} />
        </Campo>
      )}
      <Campo etiqueta="Clave nueva" ayuda={`Mínimo ${MINIMO} caracteres.`}>
        <Entrada type="password" autoComplete="new-password" value={nueva} onChange={(e) => setNueva(e.target.value)} />
      </Campo>
      <Campo etiqueta="Repetir clave nueva">
        <Entrada type="password" autoComplete="new-password" value={repetida} onChange={(e) => setRepetida(e.target.value)} />
      </Campo>
      {problema && <p className="text-sm text-danger">{problema}</p>}
      <Boton type="submit" tamano="lg" className="mt-1" disabled={!lista || ocupado}>
        {ocupado ? "Guardando…" : "Guardar clave"}
      </Boton>
    </form>
  );
}

export function CambioObligatorio({ nombre }: { nombre: string }) {
  const { acciones } = useStore();
  return (
    <div className="flex flex-1 items-center justify-center px-6 py-10">
      <div className="w-full max-w-sm">
        <Sello tamano={48} />
        <h1 className="mt-5 font-titulo text-2xl font-bold">Hola, {nombre.split(" ")[0]}</h1>
        <p className="mb-6 mt-1 text-[15px] text-muted">Antes de empezar, elegí una clave que solo vos sepas.</p>
        <FormularioClave pideActual={false} />
        <button type="button" onClick={() => void acciones.cerrarSesion()} className="mt-4 w-full text-center text-sm text-muted hover:text-foreground">
          Salir
        </button>
      </div>
    </div>
  );
}
