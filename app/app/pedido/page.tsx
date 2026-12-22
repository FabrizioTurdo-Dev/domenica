"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { clsx } from "clsx";
import { ChevronLeft, Clock } from "lucide-react";
import { Boton } from "@/components/ui/boton";
import { AreaTexto, Campo } from "@/components/ui/campos";
import { FotoPlato } from "@/components/ui/foto-plato";
import { useAvisar } from "@/components/ui/avisos";
import { useStore } from "@/lib/store";
import { empresaPorId, menuPublicado, pedidoActivoDe, platoPorId } from "@/lib/consultas";
import { fechaLarga } from "@/lib/fechas";
import { primerDiaPedible, puedeCambiar, puedePedir, textoLimiteCambios } from "@/lib/horarios";
import { EMPANADAS, GUARNICIONES, SALSAS, TARTINES } from "@/lib/datos/platos";
import type { Usuario } from "@/lib/tipos";

export default function Pagina() {
  return (
    <Suspense fallback={null}>
      <ConfirmarPedido />
    </Suspense>
  );
}

function ConfirmarPedido() {
  const { estado, ahora, acciones } = useStore();
  const router = useRouter();
  const avisar = useAvisar();
  const params = useSearchParams();
  const fecha = params.get("fecha") ?? primerDiaPedible(ahora, estado.configuracion, estado.feriados);

  const usuario = estado.usuarios.find((u) => u.id === estado.sesion?.usuarioId) as Usuario;
  const empresa = usuario.empresaId ? empresaPorId(estado, usuario.empresaId) : undefined;
  const menu = menuPublicado(estado, fecha);
  const existente = pedidoActivoDe(estado, usuario.id, fecha);
  const platoId = params.get("plato") ?? existente?.platoId ?? menu?.platoIds[0];
  const plato = platoId ? platoPorId(estado, platoId) : undefined;

  const mismoPlato = existente?.platoId === platoId;
  const [guarnicion, setGuarnicion] = useState<string | undefined>(mismoPlato ? existente?.guarnicion : undefined);
  const [aclaracion, setAclaracion] = useState(mismoPlato ? (existente?.aclaracion ?? "") : "");

  // Pedir de cero cierra con la hora de corte; cambiar un pedido ya hecho cierra antes, con la hora de cambios.
  const abierto = existente
    ? puedeCambiar(fecha, ahora, estado.configuracion, estado.feriados)
    : puedePedir(fecha, ahora, estado.configuracion, estado.feriados);
  const enMenu = !!plato && !!menu?.platoIds.includes(plato.id);

  // Opciones "a elección" según el tipo de plato.
  const opciones = plato ? opcionesPara(plato.id, plato.etiquetas.includes("con-guarnicion")) : null;

  const confirmar = () => {
    if (!plato || !abierto || !enMenu) return;
    acciones.guardarPedido({
      empleadoId: usuario.id,
      fecha,
      platoId: plato.id,
      guarnicion,
      aclaracion: aclaracion.trim() || undefined,
    });
    avisar(existente ? "Pedido actualizado" : "Pedido confirmado");
    router.push("/app/mis-pedidos");
  };

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center gap-3 px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-4">
        <button
          type="button"
          onClick={() => router.back()}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card"
          aria-label="Volver"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <h1 className="font-titulo text-2xl font-bold">{existente ? "Cambiar pedido" : "Tu pedido"}</h1>
      </header>

      <div className="flex flex-1 flex-col gap-4 px-5">
        <section className="rounded-[12px] border border-border bg-card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Entrega</p>
          <p className="mt-1 font-titulo text-lg font-bold">
            {fechaLarga(fecha)}
            {empresa && <span className="font-sans font-medium text-muted"> · {empresa.horarioEntrega}</span>}
          </p>
          {empresa && (
            <p className="text-[15px] text-muted">
              {empresa.nombre} · {empresa.puntoEntrega.toLowerCase()}
            </p>
          )}
        </section>

        {!plato || !enMenu ? (
          <section className="rounded-[12px] border border-dashed border-border p-6 text-center text-sm text-muted">
            Ese plato no está en el menú de este día.
          </section>
        ) : (
          <section className="rounded-[12px] border border-border bg-card p-4">
            <div className="flex items-center gap-4">
              <FotoPlato categoria={plato.categoria} tamano="md" />
              <div className="min-w-0">
                <h2 className="font-titulo text-[17px] font-bold leading-snug">{plato.nombre}</h2>
                <p className="text-sm text-muted">1 vianda</p>
              </div>
            </div>

            {opciones && (
              <div className="mt-4">
                <p className="text-sm font-medium">{opciones.titulo}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {opciones.lista.map((g) => {
                    const sel = guarnicion === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGuarnicion(sel ? undefined : g)}
                        className={clsx(
                          "h-10 rounded-full border px-4 text-sm font-medium transition-colors",
                          sel ? "border-primary bg-primary text-white" : "border-border bg-card text-foreground hover:bg-muted-soft",
                        )}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <Campo etiqueta="Aclaraciones" className="mt-4">
              <AreaTexto
                value={aclaracion}
                onChange={(e) => setAclaracion(e.target.value)}
                placeholder="Ej.: sin cebolla"
                rows={2}
                className="min-h-[3.25rem] bg-background"
                maxLength={120}
              />
            </Campo>
          </section>
        )}

        <section
          className={clsx(
            "flex items-start gap-3 rounded-[12px] px-4 py-3.5 text-[15px]",
            abierto ? "bg-sage-soft text-foreground" : "bg-muted-soft text-muted",
          )}
        >
          <Clock className={clsx("mt-0.5 h-5 w-5 shrink-0", abierto ? "text-primary" : "")} strokeWidth={1.8} />
          {abierto ? (
            <p>
              La vianda la cubre tu empresa. Podés cambiar o cancelar el pedido hasta el{" "}
              <strong className="text-primary">{textoLimiteCambios(fecha, estado.configuracion, estado.feriados)}</strong>.
            </p>
          ) : (
            <p>{existente ? "Ya cerró el horario para cambiar este pedido." : "Los pedidos para este día ya cerraron."}</p>
          )}
        </section>
      </div>

      <div className="sticky bottom-0 mt-6 bg-gradient-to-t from-background via-background to-transparent px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-6">
        <Boton tamano="lg" className="h-14 w-full rounded-[14px] text-[17px]" disabled={!abierto || !enMenu} onClick={confirmar}>
          {existente ? "Guardar cambios" : "Confirmar pedido"}
        </Boton>
      </div>
    </div>
  );
}

function opcionesPara(platoId: string, conGuarnicion: boolean): { titulo: string; lista: readonly string[] } | null {
  if (platoId.startsWith("empanadas")) return { titulo: "Gustos de las empanadas", lista: EMPANADAS };
  if (platoId.startsWith("tartines")) return { titulo: "Gustos de los tartines", lista: TARTINES };
  if (["ravioles-con-salsa", "noquis-con-salsa", "fideos-con-salsa", "canelones-de-verdura", "canelones-de-jamon-queso-y-ricota", "crepes-de-calabaza"].includes(platoId)) {
    return { titulo: "Salsa", lista: SALSAS };
  }
  if (conGuarnicion) return { titulo: "Guarnición", lista: GUARNICIONES };
  return null;
}
