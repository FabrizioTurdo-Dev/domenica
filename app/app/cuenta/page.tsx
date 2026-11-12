"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { KeyRound, LogOut, ChevronRight } from "lucide-react";
import { Boton } from "@/components/ui/boton";
import { Campo, Entrada } from "@/components/ui/campos";
import { Dialogo } from "@/components/ui/dialogo";
import { useAvisar } from "@/components/ui/avisos";
import { useStore } from "@/lib/store";
import { empresaPorId, iniciales } from "@/lib/consultas";
import type { Usuario } from "@/lib/tipos";

export default function Cuenta() {
  const { estado, acciones } = useStore();
  const router = useRouter();
  const avisar = useAvisar();
  const usuario = estado.usuarios.find((u) => u.id === estado.sesion?.usuarioId) as Usuario;
  const empresa = usuario.empresaId ? empresaPorId(estado, usuario.empresaId) : undefined;
  const [cambiandoClave, setCambiandoClave] = useState(false);

  const salir = () => {
    acciones.cerrarSesion();
    router.push("/");
  };

  return (
    <div className="flex flex-1 flex-col gap-6 px-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <header className="flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary font-titulo text-2xl font-bold text-white">
          {iniciales(usuario.nombre)}
        </div>
        <div>
          <h1 className="font-titulo text-2xl font-bold leading-tight">{usuario.nombre}</h1>
          <p className="text-sm text-muted">{empresa?.nombre}</p>
        </div>
      </header>

      <section className="divide-y divide-border rounded-[12px] border border-border bg-card">
        <Dato etiqueta="Usuario" valor={usuario.usuario} />
        {usuario.legajo && <Dato etiqueta="Legajo" valor={usuario.legajo} />}
        {usuario.telefono && <Dato etiqueta="Celular" valor={usuario.telefono} />}
        {empresa && <Dato etiqueta="Entrega" valor={`${empresa.horarioEntrega} · ${empresa.puntoEntrega}`} />}
      </section>

      <section className="divide-y divide-border rounded-[12px] border border-border bg-card">
        <button
          type="button"
          onClick={() => setCambiandoClave(true)}
          className="flex h-14 w-full items-center gap-3 px-4 text-left text-[15px] font-medium hover:bg-muted-soft/60"
        >
          <KeyRound className="h-5 w-5 text-muted" strokeWidth={1.8} />
          <span className="flex-1">Cambiar clave</span>
          <ChevronRight className="h-4 w-4 text-muted" />
        </button>
        <button
          type="button"
          onClick={salir}
          className="flex h-14 w-full items-center gap-3 px-4 text-left text-[15px] font-medium text-danger hover:bg-danger-soft/50"
        >
          <LogOut className="h-5 w-5" strokeWidth={1.8} />
          <span className="flex-1">Cerrar sesión</span>
        </button>
      </section>

      <p className="text-center text-xs text-muted">
        ¿Dudas con tu vianda? Hablá con {empresa?.contactoNombre ?? "tu encargado"} en {empresa?.nombre ?? "tu empresa"}.
      </p>

      <Dialogo
        abierto={cambiandoClave}
        onCerrar={() => setCambiandoClave(false)}
        titulo="Cambiar clave"
        ancho="sm"
        pie={
          <>
            <Boton variante="secundario" onClick={() => setCambiandoClave(false)}>
              Cancelar
            </Boton>
            <Boton
              onClick={() => {
                setCambiandoClave(false);
                avisar("Clave actualizada");
              }}
            >
              Guardar
            </Boton>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <Campo etiqueta="Clave actual">
            <Entrada type="password" placeholder="••••••••" />
          </Campo>
          <Campo etiqueta="Clave nueva" ayuda="Mínimo 8 caracteres.">
            <Entrada type="password" placeholder="••••••••" />
          </Campo>
          <Campo etiqueta="Repetir clave nueva">
            <Entrada type="password" placeholder="••••••••" />
          </Campo>
        </div>
      </Dialogo>
    </div>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3.5">
      <span className="text-sm text-muted">{etiqueta}</span>
      <span className="text-right text-[15px] font-medium">{valor}</span>
    </div>
  );
}
