"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { clsx } from "clsx";
import { AlertTriangle, Clock, Lock, MessageSquareText, Printer } from "lucide-react";
import { Boton } from "@/components/ui/boton";
import { Encabezado, Tarjeta, Vacio } from "@/components/ui/tarjeta";
import { SelectorDia } from "@/components/admin/selector-dia";
import { useStore } from "@/lib/store";
import { cocinaDeDia, pedidosActivosDeDia, type PlatoCocina } from "@/lib/consultas";
import { TITULO_OPCIONES } from "@/lib/datos/platos";
import { aISO, diaYNumero, sumarDias } from "@/lib/fechas";
import { limitePedido, proximoDiaServicio, textoLimitePedido } from "@/lib/horarios";

export default function Pagina() {
  return (
    <Suspense fallback={null}>
      <Cocina />
    </Suspense>
  );
}

// Qué hay que cocinar para un día, sumando todas las empresas. Se imprime y se pega en la cocina.

function Cocina() {
  const { estado, ahora } = useStore();
  const cfg = estado.configuracion;
  const pedida = useSearchParams().get("fecha");
  // Por defecto, lo que se prepara para el próximo día de entrega.
  const [fecha, setFecha] = useState(() => pedida ?? proximoDiaServicio(sumarDias(aISO(ahora), 1), cfg, estado.feriados));

  const { total, platos, acompanamientos } = cocinaDeDia(estado, fecha);
  const cerrado = ahora.getTime() >= limitePedido(fecha, cfg, estado.feriados).getTime();
  const limite = textoLimitePedido(fecha, cfg, estado.feriados);

  return (
    <div className="flex flex-col gap-6">
      <Encabezado
        titulo={`Cocina · ${diaYNumero(fecha)}`}
        descripcion={`${total} ${total === 1 ? "vianda" : "viandas"} para preparar, sumando todas las empresas.`}
        acciones={
          <Boton className="no-imprimir" onClick={() => window.print()} disabled={total === 0}>
            <Printer className="h-4 w-4" /> Imprimir
          </Boton>
        }
      />

      <div className="no-imprimir">
        <SelectorDia fecha={fecha} onCambiar={setFecha} contador={(f) => pedidosActivosDeDia(estado, f).length} />
      </div>

      <p
        className={clsx(
          "flex items-start gap-3 rounded-[12px] border px-4 py-3 text-[15px]",
          cerrado ? "border-border bg-sage-soft text-primary" : "border-warning/30 bg-warning-soft text-warning",
        )}
      >
        {cerrado ? <Lock className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.8} /> : <Clock className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.8} />}
        <span>
          {cerrado ? (
            <>
              <strong>Lista definitiva.</strong> Los pedidos cerraron el {limite}.
            </>
          ) : (
            <>
              <strong>Lista provisoria.</strong> Pueden entrar pedidos hasta el {limite}.
            </>
          )}
        </span>
      </p>

      {total === 0 ? (
        <Vacio titulo="No hay pedidos para este día" detalle="A medida que los empleados pidan, acá se suma lo que hay que cocinar." />
      ) : (
        <>
          {acompanamientos.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 print:grid-cols-2">
              {acompanamientos.map(({ tipo, conteo }) => (
                <Tarjeta key={tipo} className="p-5 print:break-inside-avoid">
                  <h2 className="font-titulo text-xl font-bold">{tipo === "guarnicion" ? "Guarniciones en total" : "Salsas en total"}</h2>
                  <ListaConteo conteo={conteo} className="mt-2" />
                </Tarjeta>
              ))}
            </div>
          )}

          <section className="flex flex-col gap-4">
            <h2 className="font-titulo text-2xl font-bold">Plato por plato</h2>
            <div className="grid gap-4 lg:grid-cols-2 print:grid-cols-2">
              {platos.map((p) => (
                <FichaPlato key={p.plato.id} datos={p} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function FichaPlato({ datos: { plato, cantidad, elecciones, porOpcion, sinElegir, aclaraciones } }: { datos: PlatoCocina }) {
  const titulo = plato.opciones && TITULO_OPCIONES[plato.opciones];
  return (
    <Tarjeta className="flex flex-col gap-3 p-5 print:break-inside-avoid">
      <div className="flex items-start justify-between gap-4">
        <h3 className="font-titulo text-lg font-bold leading-snug">{plato.nombre}</h3>
        <span className="font-titulo text-3xl font-bold leading-none text-primary">{cantidad}</span>
      </div>

      {elecciones.length > 0 && <ListaConteo conteo={elecciones} />}

      {porOpcion.length > 0 && (
        <p className="text-sm text-muted">
          <span className="font-medium text-foreground">Viandas que llevan cada uno:</span>{" "}
          {porOpcion.map((o) => `${o.nombre.toLowerCase()} ${o.cantidad}`).join(" · ")}
        </p>
      )}

      {sinElegir > 0 && titulo && (
        <p className="flex items-center gap-2 text-sm font-medium text-warning">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {sinElegir} sin elegir {titulo.toLowerCase()}
        </p>
      )}

      {aclaraciones.length > 0 && (
        <ul className="flex flex-col gap-1.5 border-t border-border pt-3 text-sm">
          {aclaraciones.map((a) => (
            <li key={a.id} className="flex items-start gap-2">
              <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-wood" />
              <span className="min-w-0 break-words">
                <strong>{a.texto}</strong>
                <span className="text-muted">
                  {" "}
                  · {a.empleado}, {a.empresa}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Tarjeta>
  );
}

function ListaConteo({ conteo, className }: { conteo: { nombre: string; cantidad: number }[]; className?: string }) {
  return (
    <ul className={clsx("divide-y divide-border", className)}>
      {conteo.map((c) => (
        <li key={c.nombre} className="flex items-baseline justify-between gap-4 py-1.5 text-[15px]">
          <span>{c.nombre}</span>
          <span className="font-titulo text-lg font-bold">{c.cantidad}</span>
        </li>
      ))}
    </ul>
  );
}
