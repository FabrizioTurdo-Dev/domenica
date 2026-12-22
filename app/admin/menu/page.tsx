"use client";

import { useState } from "react";
import { clsx } from "clsx";
import { ArrowLeftRight, ChevronLeft, ChevronRight, Plus, RefreshCw, Sparkles, X, Lock } from "lucide-react";
import { Boton } from "@/components/ui/boton";
import { Chip } from "@/components/ui/chip";
import { FotoPlato } from "@/components/ui/foto-plato";
import { Tarjeta } from "@/components/ui/tarjeta";
import { SelectorPlato } from "@/components/admin/selector-plato";
import { CabeceraMenu } from "@/components/admin/cabecera-menu";
import { useAvisar } from "@/components/ui/avisos";
import { useEjecutar } from "@/components/ui/ejecutar";
import { useStore } from "@/lib/store";
import { menuDe, pedidosActivosDeDia, platoPorId } from "@/lib/consultas";
import { aISO, diasDeSemana, lunesDe, nombreDiaCorto, numeroDia, rangoSemana, sumarDias } from "@/lib/fechas";
import { esDiaServicio, esFeriado, limitePedido } from "@/lib/horarios";

export default function MenuSemanal() {
  const { estado, ahora, acciones } = useStore();
  const avisar = useAvisar();
  const { ejecutar, ocupado } = useEjecutar();
  const cfg = estado.configuracion;
  const [lunes, setLunes] = useState(() => lunesDe(aISO(ahora)));
  const [cambiando, setCambiando] = useState<{ fecha: string; indice: number | null } | null>(null);

  const dias = diasDeSemana(lunes, cfg.diasServicio);
  const menus = dias.map((d) => menuDe(estado, d));
  const publicados = menus.filter((m) => m && m.estado === "publicado").length;
  const todoPublicado = publicados > 0 && publicados === menus.filter(Boolean).length;
  const hayBorrador = menus.some((m) => m && m.estado === "borrador");
  const esSemanaPasada = sumarDias(lunes, 6) < aISO(ahora);

  // Volver a armar toca solo borradores automáticos (o días sin menú) que todavía no pasaron.
  const hayParaArmar = dias.some((d, i) => {
    const m = menus[i];
    return d > aISO(ahora) && esDiaServicio(d, cfg, estado.feriados) && (!m || (m.tipo === "automatico" && m.estado === "borrador"));
  });

  const publicar = () =>
    void ejecutar(async () => {
      await acciones.publicarSemana(lunes, true);
      avisar("Semana publicada: los empleados ya pueden pedir");
    });

  const despublicar = () => {
    const conPedidos = dias.filter((d) => pedidosActivosDeDia(estado, d).length > 0);
    if (conPedidos.length > 0 && !window.confirm(`Hay pedidos para ${conPedidos.length} día(s) de esta semana. ¿Volver a borrador igual?`)) return;
    void ejecutar(async () => {
      await acciones.publicarSemana(lunes, false);
      avisar("Semana vuelta a borrador", "info");
    });
  };

  const rearmar = () =>
    void ejecutar(async () => {
      await acciones.rearmarSemana(lunes);
      avisar("Menú armado de nuevo", "info");
    });

  const elegirPlato = (platoId: string) => {
    if (!cambiando) return;
    const { fecha, indice } = cambiando;
    void ejecutar(() => (indice === null ? acciones.agregarPlatoAMenu(fecha, platoId) : acciones.cambiarPlatoDeMenu(fecha, indice, platoId)));
    setCambiando(null);
  };

  return (
    <div className="flex flex-col gap-5">
      <CabeceraMenu />
      <Tarjeta className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setLunes(sumarDias(lunes, -7))} className="flex h-9 w-9 items-center justify-center rounded-full border border-border hover:bg-muted-soft" aria-label="Semana anterior">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div>
            <h2 className="font-titulo text-xl font-bold leading-tight">Semana del {rangoSemana(lunes, cfg.diasServicio)}</h2>
            <p className="mt-0.5 text-sm text-muted">
              Armado automático con {cfg.platosPorDia} platos por día ·{" "}
              {todoPublicado ? (
                <span className="font-medium text-primary">Publicado</span>
              ) : hayBorrador ? (
                <span className="font-medium text-warning">Borrador sin publicar</span>
              ) : (
                "Sin menú"
              )}
            </p>
          </div>
          <button type="button" onClick={() => setLunes(sumarDias(lunes, 7))} className="flex h-9 w-9 items-center justify-center rounded-full border border-border hover:bg-muted-soft" aria-label="Semana siguiente">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        {!esSemanaPasada && (
          <div className="flex flex-wrap gap-2">
            <Boton variante="secundario" onClick={rearmar} disabled={ocupado || !hayParaArmar}>
              <RefreshCw className="h-4 w-4" /> Volver a armar
            </Boton>
            {todoPublicado ? (
              <Boton variante="secundario" onClick={despublicar} disabled={ocupado}>
                Volver a borrador
              </Boton>
            ) : (
              <Boton onClick={publicar} disabled={!hayBorrador || ocupado}>
                Publicar semana
              </Boton>
            )}
          </div>
        )}
      </Tarjeta>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {dias.map((fecha) => {
          const menu = menuDe(estado, fecha);
          const feriado = esFeriado(fecha, estado.feriados);
          const cerrado = ahora.getTime() >= limitePedido(fecha, cfg, estado.feriados).getTime();
          const pedidos = pedidosActivosDeDia(estado, fecha).length;
          const especial = menu?.tipo === "especial";
          return (
            <Tarjeta key={fecha} className={clsx("flex flex-col gap-3 p-4", especial && "border-wood/60 ring-1 ring-wood/30")}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-titulo text-lg font-bold">
                  {nombreDiaCorto(fecha)} {numeroDia(fecha)}
                </h3>
                {feriado ? (
                  <Chip tono="gris">Feriado</Chip>
                ) : especial ? (
                  <Chip tono="madera">
                    <Sparkles className="h-3 w-3" /> Especial
                  </Chip>
                ) : menu?.estado === "publicado" ? (
                  <Chip tono="verde">Publicado</Chip>
                ) : (
                  <Chip tono="gris">Automático</Chip>
                )}
              </div>
              {especial && menu?.nombre && <p className="-mt-2 text-xs text-wood">{menu.nombre}</p>}

              {feriado ? (
                <p className="rounded-[10px] bg-muted-soft p-3 text-sm text-muted">{estado.feriados.find((f) => f.fecha === fecha)?.motivo}. Sin servicio.</p>
              ) : (
                <>
                  <ul className="flex flex-col gap-2">
                    {(menu?.platoIds ?? []).map((id, i) => {
                      const plato = platoPorId(estado, id);
                      if (!plato) return null;
                      return (
                        <li key={`${id}-${i}`} className="flex items-center gap-2.5 rounded-[10px] bg-background p-2">
                          <FotoPlato categoria={plato.categoria} foto={plato.foto} tamano="xs" />
                          <span className="min-w-0 flex-1 text-sm font-medium leading-tight">{plato.nombre}</span>
                          {!cerrado && (
                            <div className="flex shrink-0">
                              <button
                                type="button"
                                onClick={() => setCambiando({ fecha, indice: i })}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-card hover:text-foreground"
                                aria-label="Cambiar plato"
                                title="Cambiar plato"
                              >
                                <ArrowLeftRight className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                disabled={ocupado}
                                onClick={() => void ejecutar(() => acciones.quitarPlatoDeMenu(fecha, i))}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-card hover:text-danger"
                                aria-label="Quitar plato"
                                title="Quitar"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  {!cerrado ? (
                    <button
                      type="button"
                      onClick={() => setCambiando({ fecha, indice: null })}
                      className="flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-dashed border-border text-sm text-muted hover:border-primary hover:text-primary"
                    >
                      <Plus className="h-4 w-4" /> Agregar plato
                    </button>
                  ) : (
                    <p className="flex items-center gap-1.5 text-xs text-muted">
                      <Lock className="h-3.5 w-3.5" /> Pedidos cerrados
                    </p>
                  )}
                  {pedidos > 0 && (
                    <p className="text-xs text-muted">
                      {pedidos} pedido{pedidos === 1 ? "" : "s"} para este día
                    </p>
                  )}
                </>
              )}
            </Tarjeta>
          );
        })}
      </div>

      <Tarjeta className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="font-titulo text-xl font-bold">Horarios</h2>
          <p className="text-sm text-muted">Se aplican a todos los días de entrega. Se cambian en Configuración.</p>
        </div>
        <div className="flex gap-6">
          <div>
            <p className="text-sm font-medium">Cierre de pedidos (día anterior)</p>
            <p className="font-titulo text-2xl font-bold">{cfg.horaCorte}</p>
          </div>
          <div>
            <p className="text-sm font-medium">Cambios hasta</p>
            <p className="font-titulo text-2xl font-bold">{cfg.horaCambios}</p>
          </div>
        </div>
      </Tarjeta>

      <SelectorPlato
        abierto={!!cambiando}
        onCerrar={() => setCambiando(null)}
        onElegir={elegirPlato}
        fecha={cambiando?.fecha}
        excluir={cambiando ? (menuDe(estado, cambiando.fecha)?.platoIds ?? []) : []}
        titulo={cambiando?.indice === null ? "Agregar plato" : "Cambiar plato"}
      />
    </div>
  );
}
