"use client";

import { useMemo, useState } from "react";
import { clsx } from "clsx";
import { Plus, Search, Pencil, ImagePlus } from "lucide-react";
import { Boton } from "@/components/ui/boton";
import { AreaTexto, Campo, Entrada, Interruptor, Selector } from "@/components/ui/campos";
import { Dialogo } from "@/components/ui/dialogo";
import { FotoPlato } from "@/components/ui/foto-plato";
import { Chip } from "@/components/ui/chip";
import { Tarjeta } from "@/components/ui/tarjeta";
import { CabeceraMenu } from "@/components/admin/cabecera-menu";
import { useAvisar } from "@/components/ui/avisos";
import { useStore } from "@/lib/store";
import { ultimaVezPorPlato } from "@/lib/armar-menu";
import { CATEGORIAS, ETIQUETAS } from "@/lib/datos/platos";
import { fechaCorta } from "@/lib/fechas";
import type { CategoriaPlato, Etiqueta, Plato } from "@/lib/tipos";

type Borrador = Omit<Plato, "id" | "activo"> & { id?: string; activo?: boolean };

const VACIO: Borrador = { nombre: "", descripcion: "", categoria: "carnes", etiquetas: [] };

export default function Catalogo() {
  const { estado, acciones } = useStore();
  const avisar = useAvisar();
  const [busqueda, setBusqueda] = useState("");
  const [categoria, setCategoria] = useState<CategoriaPlato | "todas">("todas");
  const [verInactivos, setVerInactivos] = useState(false);
  const [editando, setEditando] = useState<Borrador | null>(null);
  const ultimaVez = useMemo(() => ultimaVezPorPlato(estado.menus.filter((m) => m.estado === "publicado")), [estado.menus]);

  const q = busqueda.trim().toLowerCase();
  const lista = estado.platos
    .filter((p) => verInactivos || p.activo)
    .filter((p) => categoria === "todas" || p.categoria === categoria)
    .filter((p) => !q || p.nombre.toLowerCase().includes(q) || p.descripcion.toLowerCase().includes(q))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  const activos = estado.platos.filter((p) => p.activo).length;

  const guardar = () => {
    if (!editando || !editando.nombre.trim()) return;
    const { id, activo: _activo, ...datos } = editando;
    void _activo;
    if (id) {
      acciones.actualizarPlato(id, datos);
      avisar("Plato actualizado");
    } else {
      acciones.crearPlato(datos);
      avisar("Plato agregado al catálogo");
    }
    setEditando(null);
  };

  const alternarEtiqueta = (e: Etiqueta) => {
    if (!editando) return;
    const tiene = editando.etiquetas.includes(e);
    setEditando({ ...editando, etiquetas: tiene ? editando.etiquetas.filter((x) => x !== e) : [...editando.etiquetas, e] });
  };

  return (
    <div className="flex flex-col gap-6">
      <CabeceraMenu
        descripcion={`${activos} platos activos en el catálogo. Los platos desactivados dejan de salir en menús nuevos.`}
        acciones={
          <Boton onClick={() => setEditando({ ...VACIO })}>
            <Plus className="h-4 w-4" /> Nuevo plato
          </Boton>
        }
      />

      <Tarjeta className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Entrada placeholder="Buscar plato…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="pl-9" />
        </div>
        <Selector value={categoria} onChange={(e) => setCategoria(e.target.value as CategoriaPlato | "todas")} className="md:w-60">
          <option value="todas">Todas las categorías</option>
          {(Object.keys(CATEGORIAS) as CategoriaPlato[]).map((c) => (
            <option key={c} value={c}>
              {CATEGORIAS[c].nombre}
            </option>
          ))}
        </Selector>
        <label className="flex h-11 items-center gap-2 text-sm text-muted">
          <Interruptor activo={verInactivos} onCambio={setVerInactivos} etiqueta="Ver desactivados" />
          Ver desactivados
        </label>
      </Tarjeta>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {lista.map((p) => {
          const ultima = ultimaVez.get(p.id);
          return (
            <Tarjeta key={p.id} className={clsx("flex gap-3 p-3", !p.activo && "opacity-60")}>
              <FotoPlato categoria={p.categoria} tamano="md" />
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-titulo text-[15px] font-bold leading-snug">{p.nombre}</h3>
                  <button
                    type="button"
                    onClick={() => setEditando({ ...p })}
                    className="-mr-1 -mt-1 rounded-lg p-1.5 text-muted hover:bg-muted-soft hover:text-foreground"
                    aria-label="Editar"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-0.5 line-clamp-2 text-xs text-muted">{p.descripcion}</p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  <Chip tono="contorno">{CATEGORIAS[p.categoria].nombre}</Chip>
                  {p.etiquetas
                    .filter((e) => e !== "con-guarnicion")
                    .map((e) => (
                      <Chip key={e} tono={e === "vegetariano" ? "verde" : "gris"}>
                        {ETIQUETAS[e]}
                      </Chip>
                    ))}
                  {p.diasPermitidos && <Chip tono="madera">Mar y Jue</Chip>}
                </div>
                <div className="mt-auto flex items-center justify-between pt-2">
                  <span className="text-[11px] text-muted">{ultima ? `Última vez ${fechaCorta(ultima)}` : "Nunca salió"}</span>
                  <label className="flex items-center gap-1.5 text-xs text-muted">
                    {p.activo ? "Activo" : "Inactivo"}
                    <Interruptor activo={p.activo} onCambio={(v) => acciones.actualizarPlato(p.id, { activo: v })} etiqueta="Activo" />
                  </label>
                </div>
              </div>
            </Tarjeta>
          );
        })}
      </div>
      {lista.length === 0 && <p className="text-center text-sm text-muted">No hay platos que coincidan.</p>}

      <Dialogo
        abierto={!!editando}
        onCerrar={() => setEditando(null)}
        titulo={editando?.id ? "Editar plato" : "Nuevo plato"}
        pie={
          <>
            <Boton variante="secundario" onClick={() => setEditando(null)}>
              Cancelar
            </Boton>
            <Boton onClick={guardar} disabled={!editando?.nombre.trim()}>
              Guardar
            </Boton>
          </>
        }
      >
        {editando && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <FotoPlato categoria={editando.categoria} tamano="lg" />
              <button
                type="button"
                onClick={() => avisar("La carga de fotos se habilita cuando conectemos el almacenamiento", "info")}
                className="flex h-11 items-center gap-2 rounded-[10px] border border-dashed border-border px-4 text-sm text-muted hover:border-primary hover:text-primary"
              >
                <ImagePlus className="h-4 w-4" /> Subir foto
              </button>
            </div>
            <Campo etiqueta="Nombre">
              <Entrada value={editando.nombre} onChange={(e) => setEditando({ ...editando, nombre: e.target.value })} placeholder="Ej.: Milanesa napolitana" autoFocus />
            </Campo>
            <Campo etiqueta="Descripción" ayuda="Lo que ve el empleado debajo del nombre.">
              <AreaTexto value={editando.descripcion} onChange={(e) => setEditando({ ...editando, descripcion: e.target.value })} rows={2} />
            </Campo>
            <Campo etiqueta="Categoría" ayuda="Define cómo rota en el menú automático: proteína, pasta/masa o liviano.">
              <Selector value={editando.categoria} onChange={(e) => setEditando({ ...editando, categoria: e.target.value as CategoriaPlato })}>
                {(Object.keys(CATEGORIAS) as CategoriaPlato[]).map((c) => (
                  <option key={c} value={c}>
                    {CATEGORIAS[c].nombre}
                  </option>
                ))}
              </Selector>
            </Campo>
            <div>
              <p className="text-sm font-medium">Etiquetas</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(Object.keys(ETIQUETAS) as Etiqueta[]).map((e) => {
                  const sel = editando.etiquetas.includes(e);
                  return (
                    <button
                      key={e}
                      type="button"
                      onClick={() => alternarEtiqueta(e)}
                      className={clsx(
                        "h-9 rounded-full border px-3.5 text-sm font-medium transition-colors",
                        sel ? "border-primary bg-primary text-white" : "border-border bg-card hover:bg-muted-soft",
                      )}
                    >
                      {ETIQUETAS[e]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Dialogo>
    </div>
  );
}
