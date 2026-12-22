"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { clsx } from "clsx";
import { Dialogo } from "@/components/ui/dialogo";
import { Entrada } from "@/components/ui/campos";
import { FotoPlato } from "@/components/ui/foto-plato";
import { Chip } from "@/components/ui/chip";
import { CATEGORIAS } from "@/lib/datos/platos";
import { useStore } from "@/lib/store";
import { ultimaVezPorPlato } from "@/lib/armar-menu";
import { fechaCorta, diaSemana } from "@/lib/fechas";
import type { CategoriaPlato } from "@/lib/tipos";

// Buscador de platos del catálogo para "Cambiar plato" y para armar menús especiales.

export function SelectorPlato({
  abierto,
  onCerrar,
  onElegir,
  excluir = [],
  fecha,
  titulo = "Elegir plato",
}: {
  abierto: boolean;
  onCerrar: () => void;
  onElegir: (platoId: string) => void;
  excluir?: string[];
  fecha?: string;
  titulo?: string;
}) {
  const { estado } = useStore();
  const [busqueda, setBusqueda] = useState("");
  const [categoria, setCategoria] = useState<CategoriaPlato | "todas">("todas");
  const ultimaVez = useMemo(() => ultimaVezPorPlato(estado.menus.filter((m) => m.estado === "publicado")), [estado.menus]);

  const dow = fecha ? diaSemana(fecha) : null;
  const q = busqueda.trim().toLowerCase();

  const lista = estado.platos
    .filter((p) => p.activo && !excluir.includes(p.id))
    .filter((p) => categoria === "todas" || p.categoria === categoria)
    .filter((p) => !q || p.nombre.toLowerCase().includes(q) || p.descripcion.toLowerCase().includes(q))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  return (
    <Dialogo abierto={abierto} onCerrar={onCerrar} titulo={titulo} descripcion="Elegí un plato del catálogo" ancho="lg">
      <div className="sticky -top-4 z-10 -mx-5 -mt-4 bg-card px-5 pt-4 pb-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Entrada
            autoFocus
            placeholder="Buscar por nombre…"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="sin-scrollbar mt-3 flex gap-1.5 overflow-x-auto">
          <FiltroCat activo={categoria === "todas"} onClick={() => setCategoria("todas")}>
            Todas
          </FiltroCat>
          {(Object.keys(CATEGORIAS) as CategoriaPlato[]).map((c) => (
            <FiltroCat key={c} activo={categoria === c} onClick={() => setCategoria(c)}>
              {CATEGORIAS[c].nombre}
            </FiltroCat>
          ))}
        </div>
      </div>

      <ul className="mt-2 divide-y divide-border">
        {lista.map((p) => {
          const noVaEseDia = dow !== null && p.diasPermitidos && !p.diasPermitidos.includes(dow);
          const ultima = ultimaVez.get(p.id);
          return (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onElegir(p.id)}
                className="flex w-full items-center gap-3 py-3 text-left hover:bg-muted-soft/60 -mx-2 px-2 rounded-[10px]"
              >
                <FotoPlato categoria={p.categoria} foto={p.foto} tamano="sm" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium leading-tight">{p.nombre}</p>
                  <p className="mt-0.5 truncate text-xs text-muted">{p.descripcion}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  {noVaEseDia && <Chip tono="aviso">Otro día</Chip>}
                  <span className="text-[11px] text-muted">{ultima ? `Última vez ${fechaCorta(ultima)}` : "Nunca salió"}</span>
                </div>
              </button>
            </li>
          );
        })}
        {lista.length === 0 && <li className="py-8 text-center text-sm text-muted">No hay platos que coincidan.</li>}
      </ul>
    </Dialogo>
  );
}

function FiltroCat({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        "h-8 shrink-0 rounded-full border px-3 text-xs font-medium transition-colors",
        activo ? "border-primary bg-primary text-white" : "border-border bg-card text-muted hover:bg-muted-soft",
      )}
    >
      {children}
    </button>
  );
}
