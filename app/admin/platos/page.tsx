"use client";

import { useMemo, useState } from "react";
import { clsx } from "clsx";
import { Plus, Search, Pencil, ImagePlus } from "lucide-react";
import { Boton } from "@/components/ui/boton";
import { AreaTexto, Campo, Entrada, Interruptor, Selector } from "@/components/ui/campos";
import { CampoPesos } from "@/components/ui/campo-pesos";
import { Dialogo } from "@/components/ui/dialogo";
import { FotoPlato } from "@/components/ui/foto-plato";
import { Chip } from "@/components/ui/chip";
import { Tarjeta } from "@/components/ui/tarjeta";
import { CabeceraMenu } from "@/components/admin/cabecera-menu";
import { useAvisar } from "@/components/ui/avisos";
import { useEjecutar } from "@/components/ui/ejecutar";
import { useStore } from "@/lib/store";
import { ultimaVezPorPlato } from "@/lib/armar-menu";
import { CATEGORIAS, ETIQUETAS, TITULO_OPCIONES } from "@/lib/datos/platos";
import { fechaCorta } from "@/lib/fechas";
import { pesos } from "@/lib/consultas";
import type { CategoriaPlato, Etiqueta, Plato, TipoOpcion } from "@/lib/tipos";

type Borrador = Omit<Plato, "id" | "activo"> & { id?: string; activo?: boolean };

const VACIO: Borrador = { nombre: "", descripcion: "", categoria: "carnes", etiquetas: [] };

export default function Catalogo() {
  const { estado, acciones } = useStore();
  const avisar = useAvisar();
  const { ejecutar, ocupado } = useEjecutar();
  const [busqueda, setBusqueda] = useState("");
  const [categoria, setCategoria] = useState<CategoriaPlato | "todas">("todas");
  const [verInactivos, setVerInactivos] = useState(false);
  const [editando, setEditando] = useState<Borrador | null>(null);
  const [precioInvalido, setPrecioInvalido] = useState(false);
  const ultimaVez = useMemo(() => ultimaVezPorPlato(estado.menus.filter((m) => m.estado === "publicado")), [estado.menus]);

  const q = busqueda.trim().toLowerCase();
  const lista = estado.platos
    .filter((p) => verInactivos || p.activo)
    .filter((p) => categoria === "todas" || p.categoria === categoria)
    .filter((p) => !q || p.nombre.toLowerCase().includes(q) || p.descripcion.toLowerCase().includes(q))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  const activos = estado.platos.filter((p) => p.activo).length;

  const abrir = (b: Borrador) => {
    setPrecioInvalido(false);
    setEditando(b);
  };

  const guardar = () => {
    if (!editando || !editando.nombre.trim() || precioInvalido) return;
    const { id, activo: _activo, ...datos } = editando;
    void _activo;
    void ejecutar(async () => {
      if (id) await acciones.actualizarPlato(id, datos);
      else await acciones.crearPlato(datos);
      setEditando(null);
      avisar(id ? "Plato actualizado" : "Plato agregado al catálogo");
    });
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
          <Boton onClick={() => abrir({ ...VACIO })}>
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
              <FotoPlato categoria={p.categoria} foto={p.foto} tamano="md" />
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-titulo text-[15px] font-bold leading-snug">{p.nombre}</h3>
                    {p.precio !== undefined && <p className="text-sm font-medium text-primary">{pesos(p.precio)}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => abrir({ ...p })}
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
                    <Interruptor activo={p.activo} onCambio={(v) => void ejecutar(() => acciones.actualizarPlato(p.id, { activo: v }))} etiqueta="Activo" />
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
            <Boton onClick={guardar} disabled={!editando?.nombre.trim() || precioInvalido || ocupado}>
              Guardar
            </Boton>
          </>
        }
      >
        {editando && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <FotoPlato categoria={editando.categoria} foto={editando.foto} tamano="lg" />
              {editando.id ? (
                <label className="flex h-11 cursor-pointer items-center gap-2 rounded-[10px] border border-dashed border-border px-4 text-sm text-muted focus-within:border-primary hover:border-primary hover:text-primary">
                  <ImagePlus className="h-4 w-4" /> {ocupado ? "Subiendo…" : editando.foto ? "Cambiar foto" : "Subir foto"}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    disabled={ocupado}
                    onChange={(e) => {
                      const archivo = e.target.files?.[0];
                      const id = editando.id;
                      e.target.value = "";
                      if (!archivo || !id) return;
                      void ejecutar(async () => {
                        await acciones.subirFoto(id, archivo);
                        setEditando(null);
                        avisar("Foto guardada");
                      });
                    }}
                  />
                </label>
              ) : (
                <p className="text-sm text-muted">Guardá el plato y después editalo para sumarle la foto.</p>
              )}
            </div>
            <Campo etiqueta="Nombre">
              <Entrada value={editando.nombre} onChange={(e) => setEditando({ ...editando, nombre: e.target.value })} placeholder="Ej.: Milanesa napolitana" autoFocus />
            </Campo>
            <Campo etiqueta="Descripción" ayuda="Lo que ve el empleado debajo del nombre.">
              <AreaTexto value={editando.descripcion} onChange={(e) => setEditando({ ...editando, descripcion: e.target.value })} rows={2} />
            </Campo>
            <CampoPesos
              key={editando.id ?? "nuevo"}
              etiqueta="Precio (opcional)"
              ayuda="De referencia, solo lo ves vos. No se suma en el resumen mensual."
              inicial={editando.precio}
              onCambio={(monto) => {
                setPrecioInvalido(monto === null);
                setEditando({ ...editando, precio: monto ?? undefined });
              }}
              placeholder="Ej.: 9.500"
            />
            <Campo etiqueta="Categoría" ayuda="Define cómo rota en el menú automático: proteína, pasta/masa o liviano.">
              <Selector value={editando.categoria} onChange={(e) => setEditando({ ...editando, categoria: e.target.value as CategoriaPlato })}>
                {(Object.keys(CATEGORIAS) as CategoriaPlato[]).map((c) => (
                  <option key={c} value={c}>
                    {CATEGORIAS[c].nombre}
                  </option>
                ))}
              </Selector>
            </Campo>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo etiqueta="El empleado elige">
                <Selector
                  value={editando.opciones ?? ""}
                  onChange={(e) => setEditando({ ...editando, opciones: (e.target.value || undefined) as TipoOpcion | undefined, maxOpciones: 1 })}
                >
                  <option value="">Nada, va como viene</option>
                  {(Object.keys(TITULO_OPCIONES) as TipoOpcion[]).map((o) => (
                    <option key={o} value={o}>
                      {TITULO_OPCIONES[o]}
                    </option>
                  ))}
                </Selector>
              </Campo>
              {editando.opciones && (
                <Campo etiqueta="Hasta cuántas">
                  <Selector value={editando.maxOpciones ?? 1} onChange={(e) => setEditando({ ...editando, maxOpciones: Number(e.target.value) })}>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </Selector>
                </Campo>
              )}
            </div>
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
