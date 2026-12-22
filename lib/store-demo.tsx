"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Empresa, EstadoApp, Pedido, Plato, Usuario } from "@/lib/tipos";
import { Ctx, ESTADO_VACIO, type Acciones, type AccionesBase, type AccionesDemo, type Contexto } from "@/lib/store-contexto";
import { crearEstadoInicial, VERSION_DATOS } from "@/lib/datos/semilla";
import { armarSemana } from "@/lib/armar-menu";
import { aISO, idUnico, lunesDe, sumarDias } from "@/lib/fechas";

// Versión demo: todo el estado vive en memoria y se guarda en localStorage de este dispositivo.
// La versión real, con las mismas acciones, está en store-supabase.tsx.

const CLAVE = "domenica-viandas:estado";

function cargar(): EstadoApp | null {
  if (typeof window === "undefined") return null;
  try {
    const crudo = window.localStorage.getItem(CLAVE);
    if (!crudo) return null;
    const parseado = JSON.parse(crudo) as EstadoApp;
    if (parseado.version !== VERSION_DATOS) return null;
    return parseado;
  } catch {
    return null;
  }
}

/** Garantiza que exista menú (borrador) para la semana actual y la próxima. */
function asegurarMenus(estado: EstadoApp, ahora: Date): EstadoApp {
  const lunes = lunesDe(aISO(ahora));
  let menus = estado.menus;
  for (const offset of [0, 7]) {
    const l = sumarDias(lunes, offset);
    const faltan = armarSemana({
      lunesISO: l,
      platos: estado.platos,
      menus,
      cfg: estado.configuracion,
      feriados: estado.feriados,
      semilla: estado.semillaArmado,
    }).filter((m) => !menus.some((x) => x.fecha === m.fecha));
    if (faltan.length > 0) {
      // Si es la semana actual y no había nada, la publicamos para que la demo tenga datos.
      menus = [...menus, ...faltan.map((m) => (offset === 0 ? { ...m, estado: "publicado" as const } : m))];
    }
  }
  return menus === estado.menus ? estado : { ...estado, menus: menus.sort((a, b) => (a.fecha < b.fecha ? -1 : 1)) };
}

function calcularAhora(estado: EstadoApp | null): Date {
  if (estado?.ahoraSimulada) return new Date(estado.ahoraSimulada);
  return new Date();
}

/** Clave de mentira para mostrar el circuito: la demo no valida claves. */
const claveDemo = (e: EstadoApp, u: Usuario) =>
  `${(e.empresas.find((x) => x.id === u.empresaId)?.nombre ?? "dom").slice(0, 3).toLowerCase()}${u.usuario}`;

export function StoreDemo({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoApp>(ESTADO_VACIO);
  const [hidratado, setHidratado] = useState(false);
  // Milisegundos del reloj real; se actualiza al montar y cada 30 segundos.
  const [reloj, setReloj] = useState(0);
  const estadoRef = useRef(estado);
  useEffect(() => {
    estadoRef.current = estado;
  }, [estado]);

  // Hidratar desde localStorage después de montar (evita desajustes con el render del servidor).
  useEffect(() => {
    const guardado = cargar();
    const ahora = calcularAhora(guardado);
    // Sincronización con localStorage (sistema externo): se hace una sola vez al montar.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEstado(asegurarMenus(guardado ?? crearEstadoInicial(ahora), ahora));
    setReloj(Date.now());
    setHidratado(true);
  }, []);

  useEffect(() => {
    if (!hidratado) return;
    try {
      window.localStorage.setItem(CLAVE, JSON.stringify(estado));
    } catch {
      // sin espacio o modo privado: seguimos en memoria
    }
  }, [estado, hidratado]);

  // Reloj: refresca cada 30 segundos para que los estados de corte cambien solos.
  useEffect(() => {
    const id = window.setInterval(() => setReloj(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const ahora = useMemo(
    () => (estado.ahoraSimulada ? new Date(estado.ahoraSimulada) : new Date(reloj)),
    [estado.ahoraSimulada, reloj],
  );

  const mutar = useCallback((fn: (e: EstadoApp) => EstadoApp) => {
    setEstado((prev) => fn(prev));
  }, []);

  const demo = useMemo<AccionesDemo>(
    () => ({
      iniciarSesion: (usuarioId) => mutar((e) => ({ ...e, sesion: { usuarioId } })),
      simularAhora: (iso) =>
        mutar((e) => {
          const nuevo = { ...e, ahoraSimulada: iso };
          return asegurarMenus(nuevo, calcularAhora(nuevo));
        }),
      reiniciarDemo: () => setEstado(crearEstadoInicial(new Date())),
    }),
    [mutar],
  );

  const acciones = useMemo<Acciones>(() => {
    const ahoraISO = () => calcularAhora(estadoRef.current).toISOString();

    const base: AccionesBase = {
      ingresar: (usuario) => {
        const u = estadoRef.current.usuarios.find((x) => x.usuario.toLowerCase() === usuario.trim().toLowerCase());
        if (!u) throw new Error("No encontramos ese usuario. Probá con uno de los accesos de demo.");
        if (!u.activo) throw new Error("Este usuario fue dado de baja por su empresa.");
        mutar((e) => ({ ...e, sesion: { usuarioId: u.id } }));
      },
      cambiarClave: () => {},
      nuevoAcceso: (usuarioId) => {
        const u = estadoRef.current.usuarios.find((x) => x.id === usuarioId)!;
        return { usuarioId, nombre: u.nombre, usuario: u.usuario, telefono: u.telefono, clave: claveDemo(estadoRef.current, u) };
      },
      asegurarDesde: () => {},
      subirFoto: () => {
        throw new Error("En la demo no se pueden subir fotos.");
      },
      cerrarSesion: () => mutar((e) => ({ ...e, sesion: null })),
      guardarPedido: ({ empleadoId, fecha, platoId, guarnicion, aclaracion }) => {
        const ts = ahoraISO();
        const empleado = estadoRef.current.usuarios.find((u) => u.id === empleadoId);
        const existente = estadoRef.current.pedidos.find(
          (p) => p.empleadoId === empleadoId && p.fecha === fecha && p.estado !== "cancelado",
        );
        const pedido: Pedido = existente
          ? { ...existente, platoId, guarnicion, aclaracion, actualizadoEl: ts }
          : {
              id: idUnico("ped"),
              empleadoId,
              empresaId: empleado?.empresaId ?? "",
              fecha,
              platoId,
              guarnicion,
              aclaracion,
              estado: "confirmado",
              creadoEl: ts,
              actualizadoEl: ts,
            };
        mutar((e) => ({
          ...e,
          pedidos: existente ? e.pedidos.map((p) => (p.id === existente.id ? pedido : p)) : [...e.pedidos, pedido],
        }));
      },
      cancelarPedido: (pedidoId) =>
        mutar((e) => ({
          ...e,
          pedidos: e.pedidos.map((p) => (p.id === pedidoId ? { ...p, estado: "cancelado", actualizadoEl: ahoraISO() } : p)),
        })),

      cambiarPlatoDeMenu: (fecha, indice, platoId) =>
        mutar((e) => ({
          ...e,
          menus: e.menus.map((m) =>
            m.fecha === fecha ? { ...m, platoIds: m.platoIds.map((id, i) => (i === indice ? platoId : id)) } : m,
          ),
        })),
      quitarPlatoDeMenu: (fecha, indice) =>
        mutar((e) => ({
          ...e,
          menus: e.menus.map((m) => (m.fecha === fecha ? { ...m, platoIds: m.platoIds.filter((_, i) => i !== indice) } : m)),
        })),
      agregarPlatoAMenu: (fecha, platoId) =>
        mutar((e) => {
          const existe = e.menus.some((m) => m.fecha === fecha);
          if (!existe) {
            return { ...e, menus: [...e.menus, { fecha, tipo: "automatico", estado: "borrador", platoIds: [platoId] }] };
          }
          return {
            ...e,
            menus: e.menus.map((m) =>
              m.fecha === fecha && !m.platoIds.includes(platoId) ? { ...m, platoIds: [...m.platoIds, platoId] } : m,
            ),
          };
        }),
      rearmarSemana: (lunesISO) =>
        mutar((e) => {
          const semilla = e.semillaArmado + 1;
          const nuevos = armarSemana({
            lunesISO,
            platos: e.platos,
            menus: e.menus,
            cfg: e.configuracion,
            feriados: e.feriados,
            semilla,
            rearmar: true,
          });
          const fechas = new Set(nuevos.map((n) => n.fecha));
          return {
            ...e,
            semillaArmado: semilla,
            menus: [...e.menus.filter((m) => !fechas.has(m.fecha)), ...nuevos].sort((a, b) => (a.fecha < b.fecha ? -1 : 1)),
          };
        }),
      publicarSemana: (lunesISO, publicar) =>
        mutar((e) => {
          const fin = sumarDias(lunesISO, 6);
          return {
            ...e,
            menus: e.menus.map((m) =>
              m.fecha >= lunesISO && m.fecha <= fin ? { ...m, estado: publicar ? "publicado" : "borrador" } : m,
            ),
          };
        }),
      guardarEspecial: (menu) =>
        mutar((e) => ({
          ...e,
          menus: [...e.menus.filter((m) => m.fecha !== menu.fecha), { ...menu, tipo: "especial" as const }].sort((a, b) =>
            a.fecha < b.fecha ? -1 : 1,
          ),
        })),
      quitarEspecial: (fecha) =>
        mutar((e) => {
          const sinEspecial = e.menus.filter((m) => m.fecha !== fecha);
          const lunes = lunesDe(fecha);
          const regenerado = armarSemana({
            lunesISO: lunes,
            platos: e.platos,
            menus: sinEspecial,
            cfg: e.configuracion,
            feriados: e.feriados,
            semilla: e.semillaArmado,
          }).find((m) => m.fecha === fecha);
          return {
            ...e,
            menus: regenerado ? [...sinEspecial, regenerado].sort((a, b) => (a.fecha < b.fecha ? -1 : 1)) : sinEspecial,
          };
        }),

      crearPlato: (datos) => {
        const plato: Plato = { ...datos, id: idUnico("plato"), activo: true };
        mutar((e) => ({ ...e, platos: [...e.platos, plato] }));
      },
      actualizarPlato: (id, datos) =>
        mutar((e) => ({ ...e, platos: e.platos.map((p) => (p.id === id ? { ...p, ...datos } : p)) })),

      crearEmpresa: (datos, responsable) => {
        const empresa: Empresa = { ...datos, id: idUnico("emp"), activa: true };
        const usuario: Usuario = {
          id: idUnico("usr"),
          rol: "empresa",
          nombre: responsable.nombre,
          usuario: responsable.usuario || `rrhh.${datos.nombre.trim().toLowerCase().replace(/\s+/g, "")}`,
          empresaId: empresa.id,
          activo: true,
          creadoEl: ahoraISO(),
        };
        mutar((e) => ({ ...e, empresas: [...e.empresas, empresa], usuarios: [...e.usuarios, usuario] }));
        return {
          usuarioId: usuario.id,
          nombre: usuario.nombre,
          usuario: usuario.usuario,
          telefono: datos.contactoTelefono,
          clave: `${datos.nombre.slice(0, 3).toLowerCase()}${usuario.usuario}`,
        };
      },
      actualizarEmpresa: (id, datos) =>
        mutar((e) => ({ ...e, empresas: e.empresas.map((x) => (x.id === id ? { ...x, ...datos } : x)) })),

      crearEmpleados: (empresaId, filas) => {
        const ts = ahoraISO();
        const nuevos: Usuario[] = filas
          .filter((f) => f.nombre.trim())
          .map((f) => ({
            id: idUnico("usr"),
            rol: "empleado" as const,
            nombre: f.nombre.trim(),
            usuario: f.legajo?.trim() || f.nombre.trim().toLowerCase().replace(/\s+/g, "."),
            empresaId,
            telefono: f.telefono?.trim() || undefined,
            legajo: f.legajo?.trim() || undefined,
            activo: true,
            creadoEl: ts,
          }));
        mutar((e) => ({ ...e, usuarios: [...e.usuarios, ...nuevos] }));
        return {
          creados: nuevos.map((u) => ({
            usuarioId: u.id,
            nombre: u.nombre,
            usuario: u.usuario,
            telefono: u.telefono,
            clave: claveDemo(estadoRef.current, u),
          })),
          errores: [],
        };
      },
      darDeBaja: (usuarioId) =>
        mutar((e) => {
          const hoy = aISO(calcularAhora(e));
          return {
            ...e,
            usuarios: e.usuarios.map((u) => (u.id === usuarioId ? { ...u, activo: false } : u)),
            // Regla: al dar de baja se cancelan solos los pedidos futuros.
            pedidos: e.pedidos.map((p) =>
              p.empleadoId === usuarioId && p.fecha > hoy && p.estado === "confirmado"
                ? { ...p, estado: "cancelado", actualizadoEl: ahoraISO() }
                : p,
            ),
          };
        }),
      reactivar: (usuarioId) =>
        mutar((e) => ({ ...e, usuarios: e.usuarios.map((u) => (u.id === usuarioId ? { ...u, activo: true } : u)) })),

      registrarIngreso: (datos) =>
        mutar((e) => ({ ...e, ingresos: [...e.ingresos, { ...datos, id: idUnico("ing"), creadoEl: ahoraISO() }] })),
      quitarIngreso: (id) => mutar((e) => ({ ...e, ingresos: e.ingresos.filter((i) => i.id !== id) })),

      actualizarConfiguracion: (datos) =>
        mutar((e) => ({ ...e, configuracion: { ...e.configuracion, ...datos } })),
      agregarFeriado: (f) =>
        mutar((e) => ({
          ...e,
          feriados: [...e.feriados.filter((x) => x.fecha !== f.fecha), f].sort((a, b) => (a.fecha < b.fecha ? -1 : 1)),
        })),
      quitarFeriado: (fecha) => mutar((e) => ({ ...e, feriados: e.feriados.filter((f) => f.fecha !== fecha) })),
    };
    // Mismo contrato que la versión real: todo asíncrono, y los errores llegan como rechazo.
    return Object.fromEntries(
      Object.entries(base).map(([nombre, fn]) => [nombre, async (...args: unknown[]) => (fn as (...a: unknown[]) => unknown)(...args)]),
    ) as unknown as Acciones;
  }, [mutar]);

  const valor = useMemo<Contexto>(
    () => ({ estado, hidratado, ahora, acciones, demo, error: null, reintentar: () => {} }),
    [estado, hidratado, ahora, acciones, demo],
  );

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
