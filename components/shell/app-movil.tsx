"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { clsx } from "clsx";
import { sinBarraFinal } from "@/lib/base-path";
import { ClipboardList, UserRound, Utensils } from "lucide-react";

// Contenedor de la app del empleado: pensado para el celular.
// En una pantalla grande se muestra centrado con ancho de teléfono, así se ve igual que en el dispositivo.

const TABS = [
  { href: "/app", etiqueta: "Menú", Icono: Utensils, exacto: true },
  { href: "/app/mis-pedidos", etiqueta: "Mis pedidos", Icono: ClipboardList },
  { href: "/app/cuenta", etiqueta: "Cuenta", Icono: UserRound },
];

export function AppMovil({ children, sinTabs = false }: { children: ReactNode; sinTabs?: boolean }) {
  const pathname = sinBarraFinal(usePathname());

  return (
    <div className="flex flex-1 justify-center bg-[#ebe8df] sm:py-6">
      <div className="relative flex min-h-dvh w-full max-w-[480px] flex-col bg-background sm:min-h-[calc(100dvh-3rem)] sm:rounded-[28px] sm:border sm:border-border sm:shadow-xl sm:overflow-hidden">
        <div className="flex flex-1 flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom))]">{children}</div>

        {!sinTabs && (
          <nav className="absolute inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
            {TABS.map((tab) => {
              const activo = tab.exacto ? pathname === tab.href : pathname.startsWith(tab.href);
              return (
                <Link
                  key={tab.href}
                  href={tab.href as never}
                  className={clsx(
                    "flex h-[4.25rem] flex-col items-center justify-center gap-1 text-xs font-medium transition-colors",
                    activo ? "text-primary" : "text-muted hover:text-foreground",
                  )}
                >
                  <tab.Icono className="h-6 w-6" strokeWidth={activo ? 2.2 : 1.8} />
                  {tab.etiqueta}
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
}
