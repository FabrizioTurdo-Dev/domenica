"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { CambioObligatorio } from "@/components/shell/cambio-clave";
import { Boton } from "@/components/ui/boton";
import { usuarioActual } from "@/lib/consultas";
import type { Rol, Usuario } from "@/lib/tipos";

// Muestra cada sección solo a su rol. Es comodidad de la pantalla: quién puede ver o tocar
// cada dato lo deciden los permisos (RLS) de la base.

export function Guardia({ rol, children }: { rol: Rol; children: (usuario: Usuario) => ReactNode }) {
  const { estado, hidratado, error, reintentar } = useStore();
  const router = useRouter();
  const usuario = hidratado ? usuarioActual(estado) : null;
  const autorizado = usuario?.rol === rol && usuario.activo;

  useEffect(() => {
    if (hidratado && !autorizado) router.replace("/");
  }, [hidratado, autorizado, router]);

  if (error && !hidratado) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-10 text-center">
        <p className="text-[15px] text-muted">{error}</p>
        <Boton variante="secundario" onClick={reintentar}>
          Reintentar
        </Boton>
      </div>
    );
  }
  if (!hidratado || !usuario || !autorizado) {
    return (
      <div className="flex flex-1 items-center justify-center p-10 text-sm text-muted">
        <span className="animate-pulse">Cargando…</span>
      </div>
    );
  }
  if (usuario.debeCambiarClave) return <CambioObligatorio nombre={usuario.nombre} />;
  return <>{children(usuario)}</>;
}
