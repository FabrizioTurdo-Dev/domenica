"use client";

import { createContext, useContext } from "react";
import type { Acceso, Configuracion, Empresa, EstadoApp, Feriado, Ingreso, MenuDia, Pedido, Plato } from "@/lib/tipos";
import { CONFIG_INICIAL, VERSION_DATOS } from "@/lib/datos/semilla";

// Contrato que comparten la versión demo (store-demo) y la real (store-supabase).

export interface DatosEmpleado {
  nombre: string;
  telefono?: string;
  legajo?: string;
}

export interface ResultadoAltas {
  creados: Acceso[];
  errores: { nombre: string; motivo: string }[];
}

export interface AccionesBase {
  ingresar: (usuario: string, clave: string) => void;
  cerrarSesion: () => void;
  /** `actual` va en null solo en el cambio obligatorio del primer ingreso. */
  cambiarClave: (actual: string | null, nueva: string) => void;
  /** Genera una clave nueva para alguien que la perdió. */
  nuevoAcceso: (usuarioId: string) => Acceso;
  /** Se asegura de tener cargados los pedidos desde esa fecha. */
  asegurarDesde: (fecha: string) => void;

  guardarPedido: (datos: Pick<Pedido, "empleadoId" | "fecha" | "platoId" | "guarnicion" | "aclaracion">) => void;
  cancelarPedido: (pedidoId: string) => void;

  cambiarPlatoDeMenu: (fecha: string, indice: number, platoId: string) => void;
  quitarPlatoDeMenu: (fecha: string, indice: number) => void;
  agregarPlatoAMenu: (fecha: string, platoId: string) => void;
  rearmarSemana: (lunesISO: string) => void;
  publicarSemana: (lunesISO: string, publicar: boolean) => void;
  guardarEspecial: (menu: Omit<MenuDia, "tipo">) => void;
  quitarEspecial: (fecha: string) => void;

  crearPlato: (datos: Omit<Plato, "id" | "activo">) => void;
  actualizarPlato: (id: string, datos: Partial<Plato>) => void;
  subirFoto: (platoId: string, archivo: File) => void;

  crearEmpresa: (datos: Omit<Empresa, "id" | "activa">, responsable: { nombre: string; usuario: string }) => Acceso;
  actualizarEmpresa: (id: string, datos: Partial<Empresa>) => void;

  crearEmpleados: (empresaId: string, filas: DatosEmpleado[]) => ResultadoAltas;
  darDeBaja: (usuarioId: string) => void;
  reactivar: (usuarioId: string) => void;

  registrarIngreso: (datos: Omit<Ingreso, "id" | "creadoEl">) => void;
  quitarIngreso: (id: string) => void;

  actualizarConfiguracion: (datos: Partial<Configuracion>) => void;
  agregarFeriado: (f: Feriado) => void;
  quitarFeriado: (fecha: string) => void;
}

/** Las mismas acciones, asíncronas. Si algo falla, rechazan con un Error cuyo mensaje se puede mostrar. */
export type Acciones = {
  [K in keyof AccionesBase]: (...args: Parameters<AccionesBase[K]>) => Promise<ReturnType<AccionesBase[K]>>;
};

export interface AccionesDemo {
  iniciarSesion: (usuarioId: string) => void;
  simularAhora: (iso: string | null) => void;
  reiniciarDemo: () => void;
}

export interface Contexto {
  estado: EstadoApp;
  /** Ya se sabe si hay sesión y, si la hay, los datos están cargados. */
  hidratado: boolean;
  ahora: Date;
  acciones: Acciones;
  /** Controles que existen solo en la versión demo. */
  demo: AccionesDemo | null;
  /** Problema al cargar los datos (sin conexión, por ejemplo). */
  error: string | null;
  reintentar: () => void;
}

// Estado vacío y determinístico para el prerender; el real se carga al montar.
export const ESTADO_VACIO: EstadoApp = {
  version: VERSION_DATOS,
  platos: [],
  opciones: { guarnicion: [], salsa: [], empanada: [], tartin: [], ingrediente: [] },
  empresas: [],
  usuarios: [],
  menus: [],
  pedidos: [],
  ingresos: [],
  feriados: [],
  configuracion: CONFIG_INICIAL,
  sesion: null,
  ahoraSimulada: null,
  semillaArmado: 1,
};

export const Ctx = createContext<Contexto | null>(null);

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore debe usarse dentro de <StoreProvider>");
  return ctx;
}
