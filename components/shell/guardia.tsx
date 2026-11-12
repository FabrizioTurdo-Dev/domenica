"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { usuarioActual } from "@/lib/consultas";
import type { Rol, Usuario } from "@/lib/tipos";

// Protege una sección por rol. En producción esto lo hace middleware.ts con la sesión de Supabase.

export function Guardia({ rol, children }: { rol: Rol; children: (usuario: Usuario) => ReactNode }) {
  const { estado, hidratado } = useStore();
  const router = useRouter();
  const usuario = hidratado ? usuarioActual(estado) : null;
  const autorizado = usuario?.rol === rol && usuario.activo;

  useEffect(() => {
    if (hidratado && !autorizado) router.replace("/");
  }, [hidratado, autorizado, router]);

  if (!hidratado || !usuario || !autorizado) {
    return (
      <div className="flex flex-1 items-center justify-center p-10 text-sm text-muted">
        <span className="animate-pulse">Cargando…</span>
      </div>
    );
  }
  return <>{children(usuario)}</>;
}
