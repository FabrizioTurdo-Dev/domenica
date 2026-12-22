"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { clsx } from "clsx";
import { LogOut, Menu, X, Clock, type LucideIcon } from "lucide-react";
import { Marca } from "@/components/marca/logo";
import { useStore } from "@/lib/store";
import { sinBarraFinal } from "@/lib/base-path";
import { iniciales } from "@/lib/consultas";
import { aISO, fechaCorta, horaCorta } from "@/lib/fechas";
import type { Usuario } from "@/lib/tipos";

export interface ItemMenu {
  href: string;
  etiqueta: string;
  Icono: LucideIcon;
  exacto?: boolean;
  /** Otras rutas que también resaltan este ítem (ej. el catálogo dentro de "Menú y platos"). */
  rutas?: string[];
}

// Panel con menú lateral para Doménica y para las empresas.
// En escritorio el menú es fijo a la izquierda; en el celular se abre desde la barra superior.

export function PanelLateral({
  usuario,
  items,
  titulo,
  subtitulo,
  children,
}: {
  usuario: Usuario;
  items: ItemMenu[];
  titulo: string;
  subtitulo?: string;
  children: ReactNode;
}) {
  const [abierto, setAbierto] = useState(false);
  const pathname = sinBarraFinal(usePathname());
  const router = useRouter();
  const { acciones, ahora, estado } = useStore();

  const salir = () => {
    void acciones.cerrarSesion().finally(() => router.push("/"));
  };

  const esActivo = (item: ItemMenu) =>
    item.exacto
      ? pathname === item.href
      : pathname.startsWith(item.href) || (item.rutas ?? []).some((r) => pathname.startsWith(r));

  const nav = (
    <nav className="flex flex-col gap-1">
      {items.map((item) => {
        const activo = esActivo(item);
        return (
          <Link
            key={item.href}
            href={item.href as never}
            onClick={() => setAbierto(false)}
            className={clsx(
              "flex h-11 items-center gap-3 rounded-[10px] px-3 text-[15px] font-medium transition-colors",
              activo ? "bg-sage-soft text-primary" : "text-foreground hover:bg-muted-soft",
            )}
          >
            <item.Icono className="h-[18px] w-[18px]" strokeWidth={1.8} />
            {item.etiqueta}
          </Link>
        );
      })}
    </nav>
  );

  const pie = (
    <div className="mt-auto flex flex-col gap-3 border-t border-border pt-4">
      {estado.ahoraSimulada && (
        <div className="flex items-center gap-2 rounded-[10px] bg-warning-soft px-3 py-2 text-xs font-medium text-warning">
          <Clock className="h-3.5 w-3.5" />
          Demo: {fechaCorta(aISO(ahora))} {horaCorta(ahora)}
        </div>
      )}
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">
          {iniciales(usuario.nombre)}
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-sm font-medium">{usuario.nombre}</p>
          <p className="truncate text-xs text-muted">@{usuario.usuario}</p>
        </div>
        <button
          type="button"
          onClick={salir}
          className="rounded-full p-2 text-muted hover:bg-muted-soft hover:text-foreground"
          aria-label="Salir"
          title="Salir"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-1">
      {/* Menú lateral de escritorio */}
      <aside className="no-imprimir sticky top-0 hidden h-dvh w-[260px] shrink-0 flex-col gap-6 border-r border-border bg-card px-4 py-6 lg:flex">
        <div className="px-2">
          <Marca subtitulo={subtitulo} />
          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted">{titulo}</p>
        </div>
        {nav}
        {pie}
      </aside>

      {/* Barra superior en celular */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-imprimir sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur lg:hidden">
          <Marca subtitulo={titulo} />
          <button
            type="button"
            onClick={() => setAbierto(true)}
            className="-mr-2 rounded-full p-2 text-foreground hover:bg-muted-soft"
            aria-label="Abrir menú"
          >
            <Menu className="h-6 w-6" />
          </button>
        </header>

        {abierto && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-foreground/40" onClick={() => setAbierto(false)} />
            <div className="animar-aparecer absolute inset-y-0 right-0 flex w-[82%] max-w-xs flex-col gap-6 bg-card px-4 py-5 shadow-2xl">
              <div className="flex items-center justify-between px-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">{titulo}</p>
                <button type="button" onClick={() => setAbierto(false)} className="-mr-2 rounded-full p-2 hover:bg-muted-soft" aria-label="Cerrar">
                  <X className="h-5 w-5" />
                </button>
              </div>
              {nav}
              {pie}
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
