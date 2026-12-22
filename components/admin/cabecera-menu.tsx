"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import type { ReactNode } from "react";
import { Encabezado } from "@/components/ui/tarjeta";
import { sinBarraFinal } from "@/lib/base-path";

const PESTANAS = [
  { href: "/admin/menu", etiqueta: "Menú de la semana", exacto: true },
  { href: "/admin/platos", etiqueta: "Catálogo de platos" },
  { href: "/admin/menu/especiales", etiqueta: "Menús especiales" },
];

// Encabezado compartido de "Menú y platos" con sus tres pestañas.

export function CabeceraMenu({ descripcion, acciones }: { descripcion?: ReactNode; acciones?: ReactNode }) {
  const pathname = sinBarraFinal(usePathname());
  return (
    <div className="flex flex-col gap-5">
      <Encabezado
        titulo="Menú y platos"
        descripcion={descripcion ?? "Cargás tus platos una vez; la plataforma arma el menú de cada semana y vos lo revisás antes de publicarlo."}
        acciones={acciones}
      />
      <div className="sin-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
        {PESTANAS.map((p) => {
          const activo = p.exacto ? pathname === p.href : pathname.startsWith(p.href);
          return (
            <Link
              key={p.href}
              href={p.href as never}
              className={clsx(
                "flex h-11 shrink-0 items-center rounded-[10px] border px-4 text-[15px] font-medium transition-colors",
                activo ? "border-primary bg-primary text-white" : "border-border bg-card hover:bg-muted-soft",
              )}
            >
              {p.etiqueta}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
