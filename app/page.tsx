"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Building2, ChefHat, Smartphone, RotateCcw } from "lucide-react";
import { Sello } from "@/components/marca/logo";
import { Boton } from "@/components/ui/boton";
import { Campo, Entrada } from "@/components/ui/campos";
import { RelojDemo } from "@/components/demo/reloj-demo";
import { useStore } from "@/lib/store";
import { usuarioActual } from "@/lib/consultas";
import type { Rol } from "@/lib/tipos";

const RUTA_POR_ROL: Record<Rol, string> = { admin: "/admin", empresa: "/empresa", empleado: "/app" };

const ACCESOS: { rol: Rol; usuarioId: string; titulo: string; detalle: string; Icono: typeof ChefHat }[] = [
  { rol: "empleado", usuarioId: "usr_juan", titulo: "Empleado", detalle: "Juan Pérez · Andreani", Icono: Smartphone },
  { rol: "empresa", usuarioId: "usr_rrhh_andreani", titulo: "Empresa", detalle: "RRHH de Andreani", Icono: Building2 },
  { rol: "admin", usuarioId: "usr_domenica", titulo: "Casa de comidas", detalle: "Panel de Doménica", Icono: ChefHat },
];

export default function PaginaIngreso() {
  const { estado, hidratado, acciones, demo, error: errorCarga, reintentar } = useStore();
  const [entrando, setEntrando] = useState(false);
  const router = useRouter();
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Si ya hay sesión, vamos directo al panel que corresponde.
  useEffect(() => {
    if (!hidratado) return;
    const actual = usuarioActual(estado);
    if (actual?.activo) router.replace(RUTA_POR_ROL[actual.rol] as never);
  }, [hidratado, estado, router]);

  const entrarComo = (usuarioId: string, rol: Rol) => {
    demo?.iniciarSesion(usuarioId);
    router.push(RUTA_POR_ROL[rol] as never);
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usuario.trim() || (!demo && !clave)) {
      setError(demo ? "Escribí tu usuario." : "Escribí tu usuario y tu clave.");
      return;
    }
    setError(null);
    setEntrando(true);
    try {
      await acciones.ingresar(usuario, clave); // al quedar la sesión abierta, el efecto de arriba lleva al panel
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo ingresar.");
    } finally {
      setEntrando(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      {/* Panel de marca */}
      <section className="relative flex flex-col justify-between overflow-hidden bg-primary px-6 py-8 text-white lg:w-[46%] lg:px-14 lg:py-14">
        <Hojas />
        <div className="relative flex items-center gap-3">
          <Sello tamano={44} invertido />
          <div className="leading-tight">
            <p className="font-titulo text-xl font-bold">Doménica</p>
            <p className="text-sm text-white/75">Casa de comidas · Ing. Maschwitz</p>
          </div>
        </div>

        <div className="relative mt-10 max-w-md lg:mt-0">
          <h1 className="font-titulo text-4xl font-bold leading-[1.1] lg:text-5xl">
            Viandas para tu equipo, sin vueltas.
          </h1>
          <p className="mt-4 text-[17px] leading-relaxed text-white/85">
            La empresa da de alta a su gente, cada uno elige su plato desde el celular y Doménica recibe los pedidos
            listos para cocinar y repartir.
          </p>
          <ol className="mt-8 space-y-3 text-[15px]">
            <Paso n={1}>Doménica carga sus platos una vez y la plataforma arma el menú de cada semana.</Paso>
            <Paso n={2}>Cada empleado elige su vianda para cualquier día publicado, hasta las 11:00 del día anterior.</Paso>
            <Paso n={3}>A las 11:00 se cierran los pedidos y aparecen separados por empresa, listos para rotular.</Paso>
          </ol>
        </div>

        <p className="relative mt-10 text-xs text-white/60 lg:mt-0">
          {demo
            ? "Versión de demostración · Los datos son de ejemplo y se guardan solo en este dispositivo."
            : "Doménica · Comidas caseras · Chacabuco 1775, Ing. Maschwitz"}
        </p>
      </section>

      {/* Ingreso */}
      <section className="flex flex-1 flex-col justify-center px-6 py-10 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <h2 className="font-titulo text-2xl font-bold">Ingresar</h2>
          <p className="mt-1 text-sm text-muted">Entrá con el usuario que te dio tu empresa.</p>

          <form onSubmit={enviar} className="mt-6 flex flex-col gap-4">
            <Campo etiqueta="Usuario o legajo">
              <Entrada
                value={usuario}
                onChange={(e) => setUsuario(e.target.value)}
                placeholder="Ej.: 1021"
                autoComplete="username"
                inputMode="text"
              />
            </Campo>
            <Campo etiqueta="Clave">
              <Entrada
                type="password"
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </Campo>
            {error && (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            )}
            {errorCarga && !error && (
              <p role="alert" className="text-sm text-danger">
                {errorCarga}{" "}
                <button type="button" onClick={reintentar} className="font-medium underline">
                  Reintentar
                </button>
              </p>
            )}
            <Boton type="submit" tamano="lg" className="mt-1" disabled={entrando || !hidratado}>
              {entrando ? "Entrando…" : "Entrar"} <ArrowRight className="h-4 w-4" />
            </Boton>
          </form>

          {!demo && <p className="mt-6 text-sm text-muted">¿Perdiste tu clave? Pedile una nueva a quien te dio el acceso.</p>}

          {demo && (
            <>
          <div className="my-8 flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-muted">
            <span className="h-px flex-1 bg-border" />
            Accesos de demo
            <span className="h-px flex-1 bg-border" />
          </div>

          <div className="grid gap-3">
            {ACCESOS.map((a) => (
              <button
                key={a.usuarioId}
                type="button"
                onClick={() => entrarComo(a.usuarioId, a.rol)}
                className="group flex items-center gap-4 rounded-[12px] border border-border bg-card p-4 text-left transition-colors hover:border-primary/40 hover:bg-sage-soft/40"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-sage-soft text-primary">
                  <a.Icono className="h-5 w-5" strokeWidth={1.8} />
                </span>
                <span className="flex-1">
                  <span className="block font-medium">{a.titulo}</span>
                  <span className="block text-sm text-muted">{a.detalle}</span>
                </span>
                <ArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </button>
            ))}
          </div>

          <div className="mt-8 space-y-3">
            <RelojDemo />
            <button
              type="button"
              onClick={() => {
                if (window.confirm("¿Volver a cargar los datos de ejemplo? Se pierden los cambios hechos en esta demo.")) {
                  demo.reiniciarDemo();
                }
              }}
              className="flex items-center gap-1.5 text-xs text-muted hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reiniciar datos de ejemplo
            </button>
          </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

function Paso({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs font-semibold">{n}</span>
      <span className="text-white/90">{children}</span>
    </li>
  );
}

/** Hojas decorativas, en homenaje al mural de hojas del local. */
function Hojas() {
  return (
    <svg
      className="pointer-events-none absolute -right-16 -bottom-20 h-[420px] w-[420px] text-white/10 lg:h-[560px] lg:w-[560px]"
      viewBox="0 0 200 200"
      fill="currentColor"
      aria-hidden
    >
      <path d="M100 10c30 25 45 60 40 100-5 35-25 60-40 80-15-20-35-45-40-80-5-40 10-75 40-100z" />
      <path d="M100 30v150" stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.6" />
      <path d="M100 70c15-10 30-12 45-8M100 100c15-10 32-12 48-6M100 130c13-8 28-10 42-6M100 70c-15-10-30-12-45-8M100 100c-15-10-32-12-48-6M100 130c-13-8-28-10-42-6" stroke="currentColor" strokeWidth="1.2" fill="none" opacity="0.5" />
    </svg>
  );
}
