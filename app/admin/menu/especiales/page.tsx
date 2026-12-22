"use client";

import { useState } from "react";
import { Plus, Sparkles, Trash2, X, AlertTriangle } from "lucide-react";
import { Boton } from "@/components/ui/boton";
import { Campo, Entrada } from "@/components/ui/campos";
import { Dialogo } from "@/components/ui/dialogo";
import { FotoPlato } from "@/components/ui/foto-plato";
import { Chip } from "@/components/ui/chip";
import { Tarjeta, Vacio } from "@/components/ui/tarjeta";
import { SelectorPlato } from "@/components/admin/selector-plato";
import { CabeceraMenu } from "@/components/admin/cabecera-menu";
import { useAvisar } from "@/components/ui/avisos";
import { useEjecutar } from "@/components/ui/ejecutar";
import { useStore } from "@/lib/store";
import { menuDe, pedidosActivosDeDia, platoPorId, usuarioPorId } from "@/lib/consultas";
import { aISO, fechaLarga, sumarDias } from "@/lib/fechas";
import type { MenuDia } from "@/lib/tipos";

export default function Especiales() {
  const { estado, ahora, acciones } = useStore();
  const avisar = useAvisar();
  const { ejecutar, ocupado } = useEjecutar();
  const hoy = aISO(ahora);
  const especiales = estado.menus.filter((m) => m.tipo === "especial").sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
  const proximos = especiales.filter((m) => m.fecha >= hoy);
  const pasados = especiales.filter((m) => m.fecha < hoy).reverse();

  const [editando, setEditando] = useState<MenuDia | null>(null);
  const [eligiendo, setEligiendo] = useState(false);

  const nuevo = () =>
    setEditando({ fecha: sumarDias(hoy, 7), tipo: "especial", nombre: "", estado: "borrador", platoIds: [] });

  const guardar = (publicar: boolean) => {
    if (!editando || editando.platoIds.length === 0) return;
    void ejecutar(async () => {
      await acciones.guardarEspecial({ ...editando, estado: publicar ? "publicado" : "borrador" });
      setEditando(null);
      avisar(publicar ? "Menú especial publicado" : "Menú especial guardado como borrador");
    });
  };

  const quitar = (fecha: string) => {
    if (!window.confirm("¿Quitar el menú especial? Ese día vuelve al menú automático.")) return;
    void ejecutar(async () => {
      await acciones.quitarEspecial(fecha);
      avisar("El día volvió al menú automático, en borrador", "info");
    });
  };

  const afectados = editando ? pedidosActivosDeDia(estado, editando.fecha).filter((p) => !editando.platoIds.includes(p.platoId)) : [];

  return (
    <div className="flex flex-col gap-5">
      <CabeceraMenu />
      <Tarjeta className="flex flex-col gap-3 p-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="font-titulo text-xl font-bold">Menús especiales</h2>
          <p className="text-sm text-muted">
            Para un feriado, una fecha especial o un plato de temporada. Reemplaza al menú automático solo ese día.
          </p>
        </div>
        <Boton onClick={nuevo}>
          <Plus className="h-4 w-4" /> Nuevo menú especial
        </Boton>
      </Tarjeta>

      {proximos.length === 0 && <Vacio titulo="No hay menús especiales próximos" detalle="Creá uno para un día puntual: el armado automático lo respeta." />}

      <div className="grid gap-4 md:grid-cols-2">
        {proximos.map((m) => (
          <TarjetaEspecial key={m.fecha} menu={m} onEditar={() => setEditando(m)} onQuitar={() => quitar(m.fecha)} />
        ))}
      </div>

      {pasados.length > 0 && (
        <>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Anteriores</h3>
          <div className="grid gap-4 md:grid-cols-2 opacity-70">
            {pasados.map((m) => (
              <TarjetaEspecial key={m.fecha} menu={m} />
            ))}
          </div>
        </>
      )}

      <Dialogo
        abierto={!!editando}
        onCerrar={() => setEditando(null)}
        titulo={editando && menuDe(estado, editando.fecha)?.tipo === "especial" ? "Editar menú especial" : "Nuevo menú especial"}
        pie={
          <>
            <Boton variante="secundario" onClick={() => setEditando(null)}>
              Cancelar
            </Boton>
            <Boton variante="secundario" onClick={() => guardar(false)} disabled={!editando || editando.platoIds.length === 0 || ocupado}>
              Guardar borrador
            </Boton>
            <Boton onClick={() => guardar(true)} disabled={!editando || editando.platoIds.length === 0 || ocupado}>
              Publicar
            </Boton>
          </>
        }
      >
        {editando && (
          <div className="flex flex-col gap-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo etiqueta="Fecha">
                <Entrada type="date" value={editando.fecha} min={hoy} onChange={(e) => setEditando({ ...editando, fecha: e.target.value })} />
              </Campo>
              <Campo etiqueta="Nombre (opcional)">
                <Entrada
                  placeholder="Ej.: Día de la Tradición"
                  value={editando.nombre ?? ""}
                  onChange={(e) => setEditando({ ...editando, nombre: e.target.value })}
                />
              </Campo>
            </div>

            <div>
              <p className="text-sm font-medium">Platos de ese día</p>
              <ul className="mt-2 flex flex-col gap-2">
                {editando.platoIds.map((id) => {
                  const plato = platoPorId(estado, id);
                  if (!plato) return null;
                  return (
                    <li key={id} className="flex items-center gap-3 rounded-[10px] bg-background p-2">
                      <FotoPlato categoria={plato.categoria} foto={plato.foto} tamano="xs" />
                      <span className="flex-1 text-sm font-medium">{plato.nombre}</span>
                      <button
                        type="button"
                        onClick={() => setEditando({ ...editando, platoIds: editando.platoIds.filter((x) => x !== id) })}
                        className="rounded-lg p-1.5 text-muted hover:text-danger"
                        aria-label="Quitar"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
              <Boton variante="secundario" tamano="sm" className="mt-2 w-full border-dashed" onClick={() => setEligiendo(true)}>
                <Plus className="h-4 w-4" /> Agregar plato del catálogo
              </Boton>
              <p className="mt-2 text-xs text-muted">
                ¿Un plato nuevo que no está en la carta? Cargalo primero en el catálogo y después sumalo acá.
              </p>
            </div>

            {afectados.length > 0 && (
              <div className="flex gap-3 rounded-[10px] border border-warning/30 bg-warning-soft p-3 text-sm text-warning">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-medium">
                    Hay {afectados.length} pedido{afectados.length === 1 ? "" : "s"} para ese día con platos que no están en este menú.
                  </p>
                  <p className="mt-1 text-warning/90">
                    Avisales que vuelvan a elegir: {afectados.map((p) => usuarioPorId(estado, p.empleadoId)?.nombre).filter(Boolean).join(", ")}.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </Dialogo>

      <SelectorPlato
        abierto={eligiendo}
        onCerrar={() => setEligiendo(false)}
        onElegir={(id) => {
          if (editando) setEditando({ ...editando, platoIds: [...editando.platoIds, id] });
          setEligiendo(false);
        }}
        excluir={editando?.platoIds ?? []}
        fecha={editando?.fecha}
        titulo="Agregar plato al especial"
      />
    </div>
  );
}

function TarjetaEspecial({ menu, onEditar, onQuitar }: { menu: MenuDia; onEditar?: () => void; onQuitar?: () => void }) {
  const { estado } = useStore();
  return (
    <Tarjeta className="flex flex-col gap-3 border-wood/50 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-wood">
            <Sparkles className="h-3.5 w-3.5" /> Especial
          </p>
          <h3 className="mt-0.5 font-titulo text-lg font-bold leading-tight">{menu.nombre || "Menú especial"}</h3>
          <p className="text-sm text-muted">{fechaLarga(menu.fecha)}</p>
        </div>
        <Chip tono={menu.estado === "publicado" ? "verde" : "gris"}>{menu.estado === "publicado" ? "Publicado" : "Borrador"}</Chip>
      </div>
      <ul className="flex flex-col gap-1.5">
        {menu.platoIds.map((id) => {
          const plato = platoPorId(estado, id);
          return plato ? (
            <li key={id} className="flex items-center gap-2 text-sm">
              <FotoPlato categoria={plato.categoria} foto={plato.foto} tamano="xs" className="h-7 w-7 rounded-md" />
              {plato.nombre}
            </li>
          ) : null;
        })}
      </ul>
      {(onEditar || onQuitar) && (
        <div className="mt-1 flex gap-2">
          {onEditar && (
            <Boton variante="secundario" tamano="sm" onClick={onEditar}>
              Editar
            </Boton>
          )}
          {onQuitar && (
            <Boton variante="peligro" tamano="sm" onClick={onQuitar}>
              <Trash2 className="h-4 w-4" /> Quitar
            </Boton>
          )}
        </div>
      )}
    </Tarjeta>
  );
}
