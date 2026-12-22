"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Boton, clasesBoton } from "@/components/ui/boton";
import { ChipEstadoPedido } from "@/components/ui/chip";
import { Dialogo } from "@/components/ui/dialogo";
import { Vacio } from "@/components/ui/tarjeta";
import { useAvisar } from "@/components/ui/avisos";
import { useEjecutar } from "@/components/ui/ejecutar";
import { useStore } from "@/lib/store";
import { empresaPorId, pedidosDeEmpleado, platoPorId } from "@/lib/consultas";
import { aISO, capitalizar, diaYNumero } from "@/lib/fechas";
import { puedeCambiar, textoLimiteCambios } from "@/lib/horarios";
import type { Pedido, Usuario } from "@/lib/tipos";

export default function MisPedidos() {
  const { estado, ahora, acciones } = useStore();
  const avisar = useAvisar();
  const { ejecutar, ocupado } = useEjecutar();
  const usuario = estado.usuarios.find((u) => u.id === estado.sesion?.usuarioId) as Usuario;
  const empresa = usuario.empresaId ? empresaPorId(estado, usuario.empresaId) : undefined;
  const hoy = aISO(ahora);
  const todos = pedidosDeEmpleado(estado, usuario.id);
  const proximos = todos.filter((p) => p.fecha >= hoy);
  const anteriores = todos.filter((p) => p.fecha < hoy).reverse().slice(0, 15);
  const [aCancelar, setACancelar] = useState<Pedido | null>(null);

  const cancelar = () => {
    if (!aCancelar) return;
    void ejecutar(async () => {
      await acciones.cancelarPedido(aCancelar.id);
      setACancelar(null);
      avisar("Pedido cancelado", "info");
    });
  };

  return (
    <div className="flex flex-1 flex-col gap-6 px-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between gap-3">
        <h1 className="font-titulo text-3xl font-bold">Mis pedidos</h1>
        <Link href="/app" className={clasesBoton("primario", "md", "rounded-full")}>
          <Plus className="h-4 w-4" /> Nuevo pedido
        </Link>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Próximos</h2>
        {proximos.length === 0 && (
          <Vacio
            titulo="Todavía no pediste para los próximos días"
            detalle="Elegí tu vianda para cualquier día con menú publicado."
            accion={
              <Link href="/app" className={clasesBoton("secundario", "sm")}>
                Ver el menú
              </Link>
            }
          />
        )}
        {proximos.map((p) => {
          const plato = platoPorId(estado, p.platoId);
          const editable = puedeCambiar(p.fecha, ahora, estado.configuracion, estado.feriados);
          return (
            <article key={p.id} className="rounded-[12px] border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-titulo text-lg font-bold leading-snug">
                  {capitalizar(diaYNumero(p.fecha))}
                  {empresa && <span className="font-sans text-base font-medium text-muted"> · {empresa.horarioEntrega}</span>}
                </h3>
                <ChipEstadoPedido estado={p.estado} />
              </div>
              <p className="mt-1 text-[15px] text-muted">
                {plato?.nombre ?? "Plato"}
                {p.guarnicion && ` · ${p.guarnicion.toLowerCase()}`}
                {p.aclaracion && ` · ${p.aclaracion}`}
              </p>
              {editable ? (
                <>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Link href={{ pathname: "/app", query: { fecha: p.fecha } } as never} className={clasesBoton("secundario", "md")}>
                      Cambiar plato
                    </Link>
                    <Boton variante="peligro" onClick={() => setACancelar(p)}>
                      Cancelar
                    </Boton>
                  </div>
                  <p className="mt-2.5 text-xs text-muted">
                    Cambios hasta el {textoLimiteCambios(p.fecha, estado.configuracion, estado.feriados)}
                  </p>
                </>
              ) : (
                <p className="mt-2.5 text-xs text-muted">
                  Ya no se puede cambiar: cerró el {textoLimiteCambios(p.fecha, estado.configuracion, estado.feriados)}.
                </p>
              )}
            </article>
          );
        })}
      </section>

      {anteriores.length > 0 && (
        <section className="flex flex-col gap-3 pb-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Anteriores</h2>
          {anteriores.map((p) => {
            const plato = platoPorId(estado, p.platoId);
            return (
              <article key={p.id} className="rounded-[12px] border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-titulo text-lg font-bold leading-snug">{capitalizar(diaYNumero(p.fecha))}</h3>
                  <ChipEstadoPedido estado={p.estado === "confirmado" ? "entregado" : p.estado} />
                </div>
                <p className="mt-1 text-[15px] text-muted">
                  {plato?.nombre ?? "Plato"}
                  {p.aclaracion && ` · ${p.aclaracion}`}
                </p>
              </article>
            );
          })}
        </section>
      )}

      <Dialogo
        abierto={!!aCancelar}
        onCerrar={() => setACancelar(null)}
        titulo="¿Cancelar la vianda?"
        descripcion={aCancelar ? `${capitalizar(diaYNumero(aCancelar.fecha))} · ${platoPorId(estado, aCancelar.platoId)?.nombre ?? ""}` : undefined}
        ancho="sm"
        pie={
          <>
            <Boton variante="secundario" onClick={() => setACancelar(null)}>
              Volver
            </Boton>
            <Boton variante="peligro" onClick={cancelar} disabled={ocupado} className="bg-danger text-white border-danger hover:bg-danger/90">
              Sí, cancelar
            </Boton>
          </>
        }
      >
        <p className="text-[15px] text-muted">Podés volver a pedir para ese día mientras siga abierto.</p>
      </Dialogo>
    </div>
  );
}
