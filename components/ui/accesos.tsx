"use client";

import { Check, Copy, MessageCircle } from "lucide-react";
import { useState } from "react";
import { Boton } from "@/components/ui/boton";
import { Dialogo } from "@/components/ui/dialogo";
import { useStore } from "@/lib/store";
import { BASE_PATH } from "@/lib/base-path";
import type { Acceso } from "@/lib/tipos";

// Muestra usuario y clave recién generados. La clave no se guarda en ningún lado: se ve solo acá.

export function DialogoAccesos({
  accesos,
  errores = [],
  onCerrar,
}: {
  accesos: Acceso[] | null;
  errores?: { nombre: string; motivo: string }[];
  onCerrar: () => void;
}) {
  const { estado } = useStore();
  const [copiado, setCopiado] = useState(false);
  const lista = accesos ?? [];

  const direccion = () => `${window.location.origin}${BASE_PATH}/`;
  const linkWhatsApp = (a: Acceso) => {
    const texto = `Hola ${a.nombre.split(" ")[0]}! Ya tenés tu acceso a las viandas de ${estado.configuracion.nombreCasa}.\n\nEntrá en ${direccion()}\nUsuario: ${a.usuario}\nClave inicial: ${a.clave}\n\nLa primera vez te va a pedir cambiarla.`;
    const tel = (a.telefono ?? "").replace(/\D/g, "");
    return `https://wa.me/${tel ? `549${tel}` : ""}?text=${encodeURIComponent(texto)}`;
  };
  const copiar = async () => {
    await navigator.clipboard.writeText(["Nombre\tUsuario\tClave inicial", ...lista.map((a) => `${a.nombre}\t${a.usuario}\t${a.clave}`)].join("\n"));
    setCopiado(true);
  };
  const cerrar = () => {
    setCopiado(false);
    onCerrar();
  };

  return (
    <Dialogo
      abierto={!!accesos}
      onCerrar={cerrar}
      titulo={lista.length === 1 ? "Acceso listo" : lista.length === 0 ? "No se pudo dar de alta" : `${lista.length} accesos listos`}
      descripcion={lista.length > 0 ? "Pasales el usuario y la clave ahora: la clave no se vuelve a mostrar." : undefined}
      pie={
        <>
          {lista.length > 0 && (
            <Boton variante="secundario" onClick={() => void copiar()}>
              {copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copiado ? "Copiado" : "Copiar para Excel"}
            </Boton>
          )}
          <Boton onClick={cerrar}>Listo</Boton>
        </>
      }
    >
      <ul className="flex flex-col gap-2">
        {lista.map((a) => (
          <li key={a.usuarioId} className="flex items-center justify-between gap-3 rounded-[10px] bg-background p-3 text-[15px]">
            <div className="min-w-0">
              <p className="font-medium">{a.nombre}</p>
              <p className="break-all text-sm">
                <span className="text-muted">Usuario:</span> <strong>{a.usuario}</strong>
              </p>
              <p className="break-all text-sm">
                <span className="text-muted">Clave:</span> <strong className="font-mono">{a.clave}</strong>
              </p>
            </div>
            <a
              href={linkWhatsApp(a)}
              target="_blank"
              rel="noreferrer"
              className="flex h-11 shrink-0 items-center gap-2 rounded-[10px] bg-primary px-3 text-sm font-medium text-white hover:bg-primary-hover"
              aria-label={`Enviar acceso a ${a.nombre} por WhatsApp`}
            >
              <MessageCircle className="h-4 w-4" /> WhatsApp
            </a>
          </li>
        ))}
      </ul>
      {errores.length > 0 && (
        <div className="mt-3 rounded-[10px] border border-warning/30 bg-warning-soft p-3 text-sm text-warning">
          <p className="font-medium">No se dieron de alta:</p>
          <ul className="mt-1 list-disc pl-5">
            {errores.map((e, i) => (
              <li key={i}>
                {e.nombre}: {e.motivo}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Dialogo>
  );
}
