"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { clsx } from "clsx";
import { Check, Clock, Factory, Sparkles } from "lucide-react";
import { FotoPlato } from "@/components/ui/foto-plato";
import { Chip } from "@/components/ui/chip";
import { clasesBoton } from "@/components/ui/boton";
import { useStore } from "@/lib/store";
import { empresaPorId, iniciales, menuDe, menuPublicado, pedidoActivoDe, platoPorId } from "@/lib/consultas";
import { aISO, diaYNumero, diasDeSemana, lunesDe, nombreDiaCorto, numeroDia, sumarDias } from "@/lib/fechas";
import { estadoDia, primerDiaPedible, puedeCambiar, textoLimiteCambios, textoLimitePedido, type EstadoDia } from "@/lib/horarios";
import { ETIQUETAS } from "@/lib/datos/platos";
import type { Usuario } from "@/lib/tipos";

export default function Pagina() {
  return (
    <Suspense fallback={null}>
      <ElegirDia />
    </Suspense>
  );
}

function ElegirDia() {
  const { estado, ahora } = useStore();
  const router = useRouter();
  const params = useSearchParams();
  const usuario = estado.usuarios.find((u) => u.id === estado.sesion?.usuarioId) as Usuario;
  const empresa = usuario.empresaId ? empresaPorId(estado, usuario.empresaId) : undefined;
  const cfg = estado.configuracion;
  const hoy = aISO(ahora);

  // Días de esta semana y la próxima.
  const dias = useMemo(() => {
    const lunes = lunesDe(hoy);
    return [...diasDeSemana(lunes, cfg.diasServicio), ...diasDeSemana(sumarDias(lunes, 7), cfg.diasServicio)];
  }, [hoy, cfg.diasServicio]);

  const estadoDe = (fecha: string): EstadoDia => estadoDia(fecha, ahora, cfg, estado.feriados, !!menuPublicado(estado, fecha));

  // La fecha elegida: primero la que viene por URL (desde "Cambiar plato"), después la que toca el usuario.
  const [fechaElegida, setFecha] = useState<string | null>(null);
  // Si no hay ninguna, el primer día que se pueda pedir y tenga menú publicado.
  const fecha =
    fechaElegida ??
    params.get("fecha") ??
    dias.find((d) => ["abierto", "proximo"].includes(estadoDe(d))) ??
    primerDiaPedible(ahora, cfg, estado.feriados);

  const refSel = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    refSel.current?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [fecha]);

  const menu = menuDe(estado, fecha);
  const publicado = menuPublicado(estado, fecha);
  const estadoSel = estadoDe(fecha);
  const pedido = pedidoActivoDe(estado, usuario.id, fecha);
  const platoPedido = pedido ? platoPorId(estado, pedido.platoId) : undefined;
  // Con un pedido ya hecho manda la hora de cambios, que cierra antes que la de pedidos.
  const cambiosCerrados = !!pedido && !puedeCambiar(fecha, ahora, cfg, estado.feriados);
  const abierto = (estadoSel === "abierto" || estadoSel === "proximo") && !cambiosCerrados;

  return (
    <div className="flex flex-1 flex-col">
      {/* Encabezado verde */}
      <header className="bg-primary px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-white/75">Hola,</p>
            <h1 className="font-titulo text-2xl font-bold leading-tight">{usuario.nombre.split(" ")[0]}</h1>
          </div>
          <Link
            href="/app/cuenta"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white font-semibold text-primary"
            aria-label="Mi cuenta"
          >
            {iniciales(usuario.nombre)}
          </Link>
        </div>
        {empresa && (
          <p className="mt-3 flex items-center gap-2 text-[15px] text-white/90">
            <Factory className="h-4 w-4 shrink-0" strokeWidth={1.8} />
            <span>
              Entrega en <strong className="font-semibold text-white">{empresa.nombre}</strong> · {empresa.horarioEntrega} ·{" "}
              {empresa.puntoEntrega.toLowerCase()}
            </span>
          </p>
        )}
      </header>

      <div className="flex flex-1 flex-col gap-5 px-5 pt-5">
        {/* Selector de día */}
        <section>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">¿Para qué día?</p>
          <div className="sin-scrollbar -mx-5 mt-2.5 flex gap-2 overflow-x-auto px-5 pb-1">
            {dias.map((d, i) => {
              const est = estadoDe(d);
              const sel = d === fecha;
              const tiene = !!pedidoActivoDe(estado, usuario.id, d);
              const deshabilitado = est === "sin-servicio" || (d < hoy && !tiene);
              const esInicioSemana2 = i === cfg.diasServicio.length;
              return (
                <button
                  key={d}
                  ref={sel ? refSel : undefined}
                  type="button"
                  disabled={deshabilitado}
                  onClick={() => setFecha(d)}
                  className={clsx(
                    "relative flex h-[4.75rem] w-[4.6rem] shrink-0 flex-col items-center justify-center rounded-[12px] border transition-colors",
                    sel ? "border-primary bg-primary text-white" : "border-border bg-card text-foreground",
                    deshabilitado && "opacity-40",
                    esInicioSemana2 && "ml-2",
                  )}
                >
                  <span className={clsx("text-xs", sel ? "text-white/80" : "text-muted")}>{nombreDiaCorto(d)}</span>
                  <span className="font-titulo text-2xl font-bold leading-none">{numeroDia(d)}</span>
                  <span className={clsx("mt-1 text-[11px] leading-none", sel ? "text-white/80" : "text-muted")}>
                    {tiene ? (
                      <span className="inline-flex items-center gap-0.5">
                        <Check className="h-3 w-3" /> Pedido
                      </span>
                    ) : est === "cerrado" ? (
                      "Cerrado"
                    ) : est === "proximo" ? (
                      "Cierra hoy"
                    ) : est === "sin-menu" ? (
                      "Sin menú"
                    ) : (
                      " "
                    )}
                  </span>
                  {esInicioSemana2 && (
                    <span className="absolute -left-2 top-1/2 h-8 w-px -translate-y-1/2 bg-border" aria-hidden />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Aviso de horario */}
        <AvisoHorario
          estado={estadoSel}
          fecha={fecha}
          tienePedido={!!pedido}
          cambiosCerrados={cambiosCerrados}
          texto={textoLimitePedido(fecha, cfg, estado.feriados)}
          textoCambios={textoLimiteCambios(fecha, cfg, estado.feriados)}
        />

        {/* Menú del día */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-titulo text-2xl font-bold">Menú del {diaYNumero(fecha)}</h2>
            {menu?.tipo === "especial" && publicado && (
              <Chip tono="madera">
                <Sparkles className="h-3 w-3" /> Especial
              </Chip>
            )}
          </div>
          {menu?.tipo === "especial" && menu.nombre && publicado && (
            <p className="-mt-2 text-sm text-wood">{menu.nombre}</p>
          )}

          {!publicado && (
            <div className="rounded-[12px] border border-dashed border-border bg-card/60 p-6 text-center text-sm text-muted">
              {estadoSel === "sin-servicio" ? "Ese día no hay servicio." : "El menú de este día todavía no está publicado."}
            </div>
          )}

          {publicado?.platoIds.map((id) => {
            const plato = platoPorId(estado, id);
            if (!plato) return null;
            const elegido = pedido?.platoId === id;
            return (
              <article
                key={id}
                className={clsx(
                  "flex gap-4 rounded-[12px] border bg-card p-4",
                  elegido ? "border-primary/50 ring-1 ring-primary/20" : "border-border",
                )}
              >
                <FotoPlato categoria={plato.categoria} foto={plato.foto} tamano="lg" className="h-[88px] w-[88px]" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <h3 className="font-titulo text-[17px] font-bold leading-snug">{plato.nombre}</h3>
                  <p className="mt-0.5 line-clamp-2 text-sm text-muted">{plato.descripcion}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {plato.etiquetas
                      .filter((e) => e !== "con-guarnicion" && e !== "a-eleccion")
                      .map((e) => (
                        <Chip key={e} tono="contorno">
                          {ETIQUETAS[e]}
                        </Chip>
                      ))}
                  </div>
                  <div className="mt-auto flex justify-end pt-2">
                    {elegido ? (
                      abierto ? (
                        <Link
                          href={`/app/pedido?fecha=${fecha}&plato=${id}` as never}
                          className={clasesBoton("primario", "sm", "rounded-full px-4")}
                        >
                          <Check className="h-4 w-4" /> Elegido
                        </Link>
                      ) : (
                        <span className={clasesBoton("suave", "sm", "rounded-full px-4 pointer-events-none")}>
                          <Check className="h-4 w-4" /> Tu pedido
                        </span>
                      )
                    ) : abierto ? (
                      <button
                        type="button"
                        onClick={() => router.push(`/app/pedido?fecha=${fecha}&plato=${id}` as never)}
                        className={clasesBoton("secundario", "sm", "rounded-full border-primary px-5 text-primary")}
                      >
                        {pedido ? "Cambiar a este" : "Elegir"}
                      </button>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      </div>

      {/* Resumen del día elegido */}
      {pedido && platoPedido && (
        <div className="sticky bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-20 mt-4 px-5 pb-3">
          <Link
            href="/app/mis-pedidos"
            className="flex h-14 items-center justify-between rounded-[14px] bg-primary px-5 text-white shadow-lg"
          >
            <span className="font-semibold">Ver mi pedido</span>
            <span className="truncate pl-3 text-sm text-white/85">
              {platoPedido.nombre}
            </span>
          </Link>
        </div>
      )}
    </div>
  );
}

function AvisoHorario({
  estado,
  fecha,
  tienePedido,
  cambiosCerrados,
  texto,
  textoCambios,
}: {
  estado: EstadoDia;
  fecha: string;
  tienePedido: boolean;
  cambiosCerrados: boolean;
  texto: string;
  textoCambios: string;
}) {
  if (estado === "sin-servicio" || estado === "sin-menu") return null;
  const dia = diaYNumero(fecha);
  if (estado === "cerrado") {
    return (
      <div className="flex items-start gap-3 rounded-[12px] border border-border bg-muted-soft/60 px-4 py-3 text-[15px] text-muted">
        <Clock className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.8} />
        <p>
          Los pedidos para el <strong className="text-foreground">{dia}</strong> cerraron el {texto}.
          {tienePedido && " Tu vianda ya está confirmada."}
        </p>
      </div>
    );
  }
  return (
    <div
      className={clsx(
        "flex items-start gap-3 rounded-[12px] border px-4 py-3 text-[15px]",
        estado === "proximo" ? "border-warning/30 bg-warning-soft text-warning" : "border-border bg-card text-foreground",
      )}
    >
      <Clock className={clsx("mt-0.5 h-5 w-5 shrink-0", estado === "proximo" ? "text-warning" : "text-primary")} strokeWidth={1.8} />
      <p>
        {!tienePedido ? (
          <>
            Pedí para el <strong>{dia}</strong> hasta el {texto}.
          </>
        ) : cambiosCerrados ? (
          <>
            Tu vianda del <strong>{dia}</strong> está confirmada. Los cambios cerraron el {textoCambios}.
          </>
        ) : (
          <>
            Podés cambiar tu pedido del <strong>{dia}</strong> hasta el {textoCambios}.
          </>
        )}
      </p>
    </div>
  );
}
