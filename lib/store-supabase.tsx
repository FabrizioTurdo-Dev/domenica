"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Acceso, EstadoApp, MenuDia, Pedido, Plato, TipoOpcion, Usuario } from "@/lib/tipos";
import { Ctx, ESTADO_VACIO, type Acciones, type Contexto, type ResultadoAltas } from "@/lib/store-contexto";
import { emailDe, supabase } from "@/lib/supabase";
import { armarSemana } from "@/lib/armar-menu";
import { aISO, lunesDe, mesISO, sumarDias, sumarMeses } from "@/lib/fechas";
import { esDiaServicio } from "@/lib/horarios";

// Store real: lee y escribe en Supabase. La base valida todo (permisos, horarios de corte, menú publicado);
// acá solo se traducen los datos al formato que usan las pantallas.

const CADA_PEDIDOS = 20_000; // pedidos nuevos
const CADA_TODO = 5 * 60_000; // menús, platos y el resto
const POR_PAGINA = 1000;

/* ---------- Errores ---------- */

interface ErrorBase {
  message?: string;
  code?: string;
}

function mensajeDe(error: ErrorBase): string {
  const m = error.message ?? "";
  if (error.code === "P0001") return m; // reglas de la base, ya escritas en castellano
  if (error.code === "42501") return "No tenés permiso para hacer eso.";
  if (error.code === "23505") {
    if (m.includes("pedidos_un_activo_por_dia")) return "Ya tenés un pedido para ese día.";
    if (m.includes("legajo")) return "Ya hay un empleado con ese legajo.";
    return "Ya existe uno con ese nombre.";
  }
  if (/fetch|network/i.test(m)) return "No hay conexión. Revisá internet y probá de nuevo.";
  return "No se pudo guardar. Probá de nuevo.";
}

/** Devuelve los datos o lanza un Error con un mensaje para mostrar. */
async function ok<T>(consulta: PromiseLike<{ data: T; error: ErrorBase | null }>): Promise<T> {
  const { data, error } = await consulta;
  if (error) {
    console.error(error);
    throw new Error(mensajeDe(error));
  }
  return data;
}

/** Un update que no toca filas significa que los permisos lo frenaron: no hay que darlo por hecho. */
async function cambio(consulta: PromiseLike<{ data: unknown[] | null; error: ErrorBase | null }>) {
  const filas = await ok(consulta);
  if (!filas?.length) throw new Error("No tenés permiso para hacer eso.");
}

async function todas<T>(pagina: (desde: number, hasta: number) => PromiseLike<{ data: T[] | null; error: ErrorBase | null }>) {
  const filas: T[] = [];
  for (let i = 0; ; i += POR_PAGINA) {
    const lote = (await ok(pagina(i, i + POR_PAGINA - 1))) ?? [];
    filas.push(...lote);
    if (lote.length < POR_PAGINA) return filas;
  }
}

async function funcionUsuarios<T>(cuerpo: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase().functions.invoke("usuarios", { body: cuerpo });
  if (error) {
    const respuesta = (error as { context?: unknown }).context;
    const detalle = respuesta instanceof Response ? await respuesta.json().catch(() => null) : null;
    throw new Error(detalle?.error ?? "No se pudo conectar con el servidor. Probá de nuevo.");
  }
  return data as T;
}

/* ---------- Lectura ---------- */

/* eslint-disable @typescript-eslint/no-explicit-any -- filas crudas de la API; cada función las pasa a los tipos de la app */

const aPedido = (p: any): Pedido => ({
  id: p.id,
  empleadoId: p.empleado_id,
  empresaId: p.empresa_id,
  fecha: p.fecha_entrega,
  platoId: p.plato_id,
  guarnicion: p.guarnicion ?? undefined,
  aclaracion: p.aclaracion ?? undefined,
  estado: p.estado,
  creadoEl: p.creado_el,
  actualizadoEl: p.actualizado_el,
});

const aUsuario = (p: any): Usuario => ({
  id: p.id,
  rol: p.rol,
  nombre: p.nombre,
  usuario: p.usuario,
  empresaId: p.empresa_id ?? undefined,
  telefono: p.telefono ?? undefined,
  legajo: p.legajo ?? undefined,
  activo: p.activo,
  debeCambiarClave: p.debe_cambiar_clave,
  creadoEl: p.creado_el,
});

type Parte = "platos" | "empresas" | "usuarios" | "menus" | "pedidos" | "ingresos" | "feriados" | "configuracion";
const TODO: Parte[] = ["platos", "empresas", "usuarios", "menus", "pedidos", "ingresos", "feriados", "configuracion"];

const LECTORES: Record<Parte, (desde: string) => Promise<Partial<EstadoApp>>> = {
  platos: async () => {
    const db = supabase();
    const [platos, precios, opciones] = await Promise.all([
      todas<any>((a, b) => db.from("platos").select("*").order("nombre").order("id").range(a, b)),
      todas<any>((a, b) => db.from("platos_precios").select("plato_id, precio").order("plato_id").range(a, b)),
      ok(db.from("opciones").select("tipo, nombre").eq("activa", true).order("orden")),
    ]);
    const precio = new Map(precios.map((p) => [p.plato_id, Number(p.precio)]));
    const porTipo: Record<TipoOpcion, string[]> = { guarnicion: [], salsa: [], empanada: [], tartin: [], ingrediente: [] };
    for (const o of (opciones ?? []) as { tipo: TipoOpcion; nombre: string }[]) porTipo[o.tipo].push(o.nombre);
    return {
      opciones: porTipo,
      platos: platos.map(
        (p): Plato => ({
          id: p.id,
          nombre: p.nombre,
          descripcion: p.descripcion,
          categoria: p.categoria,
          etiquetas: p.etiquetas,
          activo: p.activo,
          precio: precio.get(p.id),
          opciones: p.opciones ?? undefined,
          maxOpciones: p.max_opciones,
          diasPermitidos: p.dias_permitidos ?? undefined,
          foto: p.foto_path ? db.storage.from("platos").getPublicUrl(p.foto_path).data.publicUrl : undefined,
        }),
      ),
    };
  },
  empresas: async () => ({
    empresas: ((await ok(supabase().from("empresas").select("*").order("nombre"))) ?? []).map((e: any) => ({
      id: e.id,
      nombre: e.nombre,
      direccion: e.direccion ?? "",
      horarioEntrega: (e.horario_entrega ?? "").slice(0, 5),
      puntoEntrega: e.punto_entrega ?? "",
      contactoNombre: e.contacto_nombre ?? "",
      contactoTelefono: e.contacto_telefono ?? "",
      activa: e.activa,
    })),
  }),
  usuarios: async () => ({
    usuarios: (await todas<any>((a, b) => supabase().from("perfiles").select("*").order("id").range(a, b))).map(aUsuario),
  }),
  menus: async () => {
    const filas = await todas<any>((a, b) =>
      supabase()
        .from("menus_dia")
        .select("fecha, tipo, nombre, estado, menu_items(plato_id, orden)")
        .gte("fecha", sumarDias(aISO(new Date()), -365))
        .order("fecha")
        .range(a, b),
    );
    return {
      menus: filas.map(
        (m): MenuDia => ({
          fecha: m.fecha,
          tipo: m.tipo,
          nombre: m.nombre ?? undefined,
          estado: m.estado,
          platoIds: [...m.menu_items].sort((a: any, b: any) => a.orden - b.orden).map((i: any) => i.plato_id),
        }),
      ),
    };
  },
  pedidos: async (desde) => ({
    pedidos: (
      await todas<any>((a, b) =>
        supabase().from("pedidos").select("*").gte("fecha_entrega", desde).order("fecha_entrega").order("id").range(a, b),
      )
    ).map(aPedido),
  }),
  ingresos: async () => ({
    ingresos: (await todas<any>((a, b) => supabase().from("ingresos").select("*").order("creado_el").order("id").range(a, b))).map((i) => ({
      id: i.id,
      empresaId: i.empresa_id,
      mes: i.mes.slice(0, 7),
      monto: Number(i.monto),
      nota: i.nota ?? undefined,
      creadoEl: i.creado_el,
    })),
  }),
  feriados: async () => ({
    feriados: ((await ok(supabase().from("feriados").select("fecha, motivo").order("fecha"))) ?? []) as EstadoApp["feriados"],
  }),
  configuracion: async () => {
    const c = (await ok(supabase().from("configuracion").select("*").single())) as any;
    return {
      configuracion: {
        horaCorte: c.hora_corte.slice(0, 5),
        horaCambios: c.hora_cambios.slice(0, 5),
        platosPorDia: c.platos_por_dia,
        diasServicio: c.dias_servicio,
        nombreCasa: c.nombre_casa,
      },
    };
  },
};
/* eslint-enable @typescript-eslint/no-explicit-any */

/* ---------- Escritura ---------- */

const paraBase = (menus: MenuDia[]) =>
  menus.map((m) => ({ fecha: m.fecha, tipo: m.tipo, nombre: m.nombre?.trim() || null, estado: m.estado, platos: m.platoIds }));

const guardarMenus = (menus: MenuDia[], soloNuevos = false) =>
  ok(supabase().rpc("guardar_menus", { menus: paraBase(menus), solo_nuevos: soloNuevos }));

const esBorradorAutomatico = (m: MenuDia) => m.tipo === "automatico" && m.estado === "borrador";

/** Arma borradores de esta semana y la próxima para los días que todavía no tienen menú. Nunca publica solo. */
async function armarBorradores(estado: EstadoApp): Promise<boolean> {
  if (!estado.platos.some((p) => p.activo)) return false;
  const hoy = aISO(new Date());
  let menus = estado.menus;
  const nuevos: MenuDia[] = [];
  for (const lunes of [lunesDe(hoy), sumarDias(lunesDe(hoy), 7)]) {
    const faltan = armarSemana({
      lunesISO: lunes,
      platos: estado.platos,
      menus,
      cfg: estado.configuracion,
      feriados: estado.feriados,
      semilla: 1,
    }).filter((m) => m.fecha > hoy && !menus.some((x) => x.fecha === m.fecha));
    menus = [...menus, ...faltan];
    nuevos.push(...faltan);
  }
  if (nuevos.length > 0) await guardarMenus(nuevos, true);
  return nuevos.length > 0;
}

/** Achica la foto antes de subirla: las del celular pesan varios megas. */
async function achicar(archivo: File): Promise<Blob> {
  const imagen = await createImageBitmap(archivo).catch(() => {
    throw new Error("No se pudo leer la imagen. Probá con una foto JPG o PNG.");
  });
  const escala = Math.min(1, 900 / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  lienzo.getContext("2d")!.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  return new Promise((resolver, rechazar) =>
    lienzo.toBlob((b) => (b ? resolver(b) : rechazar(new Error("No se pudo preparar la imagen."))), "image/jpeg", 0.82),
  );
}

export function StoreSupabase({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoApp>(ESTADO_VACIO);
  const [hidratado, setHidratado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloj, setReloj] = useState(0);
  const estadoRef = useRef(estado);
  const desdeRef = useRef("");
  const ultimaCargaRef = useRef(0);
  // Cambia al entrar o salir: descarta respuestas que llegan tarde de otra sesión.
  const sesionRef = useRef(0);

  useEffect(() => {
    estadoRef.current = estado;
  }, [estado]);

  const recargar = useCallback(async (partes: Parte[]) => {
    const turno = sesionRef.current;
    const parches = await Promise.all(partes.map((p) => LECTORES[p](desdeRef.current)));
    if (turno === sesionRef.current) setEstado((prev) => Object.assign({}, prev, ...parches));
  }, []);

  /** Carga todo para el usuario que ya se identificó. */
  const iniciar = useCallback(
    async (usuarioId: string) => {
      const turno = ++sesionRef.current;
      const perfil = await ok(supabase().from("perfiles").select("id, rol").eq("id", usuarioId).maybeSingle());
      if (!perfil) {
        await supabase().auth.signOut({ scope: "local" });
        throw new Error("Tu usuario está dado de baja o todavía no tiene acceso.");
      }
      desdeRef.current = `${sumarMeses(mesISO(aISO(new Date())), -1)}-01`;
      const parches = await Promise.all(TODO.map((p) => LECTORES[p](desdeRef.current)));
      const nuevo: EstadoApp = Object.assign({}, ESTADO_VACIO, ...parches, { sesion: { usuarioId } });
      if (perfil.rol === "admin") {
        // Que falle el armado automático no puede impedir entrar al panel.
        const armados = await armarBorradores(nuevo).catch((e) => (console.error(e), false));
        if (armados) Object.assign(nuevo, await LECTORES.menus(desdeRef.current));
      }
      if (turno !== sesionRef.current) return;
      ultimaCargaRef.current = Date.now();
      setReloj(Date.now());
      setEstado(nuevo);
      setError(null);
      setHidratado(true);
    },
    [],
  );

  const retomar = useCallback(async () => {
    try {
      const { data } = await supabase().auth.getSession();
      setReloj(Date.now());
      if (data.session) await iniciar(data.session.user.id);
      else setHidratado(true);
      setError(null);
    } catch (e) {
      const { data } = await supabase().auth.getSession();
      if (data.session) setError((e as Error).message);
      else setHidratado(true);
    }
  }, [iniciar]);

  useEffect(() => {
    // Sincronización inicial con la sesión guardada por Supabase (sistema externo).
    void retomar();
    const { data } = supabase().auth.onAuthStateChange((evento) => {
      if (evento === "SIGNED_OUT") {
        sesionRef.current++;
        setEstado(ESTADO_VACIO);
      }
    });
    return () => data.subscription.unsubscribe();
  }, [retomar]);

  // Reloj y novedades: así un pedido hecho en un celular aparece solo en el panel de la cocina.
  useEffect(() => {
    const id = window.setInterval(() => setReloj(Date.now()), 30_000);
    let ocupado = false;
    const novedades = async () => {
      if (ocupado || document.hidden || !estadoRef.current.sesion) return;
      ocupado = true;
      const turno = sesionRef.current;
      try {
        const ultimo = estadoRef.current.pedidos.reduce((m, p) => (p.actualizadoEl > m ? p.actualizadoEl : m), "");
        if (Date.now() - ultimaCargaRef.current > CADA_TODO) {
          await recargar(TODO);
          ultimaCargaRef.current = Date.now();
        } else if (!ultimo) {
          await recargar(["empresas", "usuarios", "pedidos"]);
        } else {
          // Dos minutos de margen, por si dos pedidos se guardaron a la vez.
          const margen = new Date(new Date(ultimo).getTime() - 120_000).toISOString();
          const filas = await todas((a, b) =>
            supabase()
              .from("pedidos")
              .select("*")
              .gte("actualizado_el", margen)
              .gte("fecha_entrega", desdeRef.current)
              .order("actualizado_el")
              .order("id")
              .range(a, b),
          );
          if (turno === sesionRef.current && filas.length > 0) {
            // Pedido de alguien recién dado de alta (o de un plato nuevo): primero se trae a quién y qué.
            const { usuarios, platos } = estadoRef.current;
            const desconocido = filas.map(aPedido).some(
              (p) => !usuarios.some((u) => u.id === p.empleadoId) || !platos.some((x) => x.id === p.platoId),
            );
            if (desconocido) await recargar(["empresas", "usuarios", "platos"]);
            if (turno !== sesionRef.current) return;
            setEstado((prev) => {
              const porId = new Map(prev.pedidos.map((p) => [p.id, p]));
              const cambiados = filas.map(aPedido).filter((p) => porId.get(p.id)?.actualizadoEl !== p.actualizadoEl);
              if (cambiados.length === 0) return prev;
              for (const p of cambiados) porId.set(p.id, p);
              return { ...prev, pedidos: [...porId.values()] };
            });
          }
        }
      } catch (e) {
        console.error(e); // sin conexión por un momento: se reintenta en la próxima vuelta
      } finally {
        ocupado = false;
      }
    };
    const id2 = window.setInterval(novedades, CADA_PEDIDOS);
    const alVolver = () => {
      if (document.hidden) return;
      setReloj(Date.now());
      if (Date.now() - ultimaCargaRef.current > 60_000) ultimaCargaRef.current = 0;
      void novedades();
    };
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      window.clearInterval(id);
      window.clearInterval(id2);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [recargar]);

  const acciones = useMemo<Acciones>(() => {
    const db = supabase;
    const conMenu = async (fecha: string, cambiar: (ids: string[]) => string[]) => {
      const actual: MenuDia = estadoRef.current.menus.find((m) => m.fecha === fecha) ?? {
        fecha,
        tipo: "automatico",
        estado: "borrador",
        platoIds: [],
      };
      await guardarMenus([{ ...actual, platoIds: [...new Set(cambiar(actual.platoIds))] }]);
      await recargar(["menus"]);
    };
    const filaPlato = (d: Partial<Plato>) => ({
      ...(d.nombre !== undefined && { nombre: d.nombre.trim() }),
      ...(d.descripcion !== undefined && { descripcion: d.descripcion.trim() }),
      ...(d.categoria !== undefined && { categoria: d.categoria }),
      ...(d.etiquetas !== undefined && { etiquetas: d.etiquetas }),
      ...(d.activo !== undefined && { activo: d.activo }),
      ...("opciones" in d && { opciones: d.opciones ?? null }),
      ...(d.maxOpciones !== undefined && { max_opciones: d.maxOpciones }),
      ...("diasPermitidos" in d && { dias_permitidos: d.diasPermitidos?.length ? d.diasPermitidos : null }),
    });
    const guardarPrecio = async (platoId: string, precio: number | undefined) => {
      const tabla = db().from("platos_precios");
      if (precio === undefined) await ok(tabla.delete().eq("plato_id", platoId));
      else await ok(tabla.upsert({ plato_id: platoId, precio }));
    };

    return {
      ingresar: async (usuario, clave) => {
        const { data, error } = await db().auth.signInWithPassword({ email: emailDe(usuario), password: clave });
        if (error) {
          if (error.code === "invalid_credentials") throw new Error("Usuario o clave incorrectos.");
          if (error.status === 429) throw new Error("Demasiados intentos. Esperá un minuto y probá de nuevo.");
          throw new Error("No se pudo ingresar. Revisá internet y probá de nuevo.");
        }
        await iniciar(data.user.id);
      },
      cerrarSesion: async () => {
        sesionRef.current++;
        await db().auth.signOut({ scope: "local" });
        setEstado(ESTADO_VACIO);
      },
      cambiarClave: async (actual, nueva) => {
        const { data } = await db().auth.getSession();
        if (!data.session) throw new Error("Tenés que ingresar de nuevo.");
        if (actual !== null) {
          const { error } = await db().auth.signInWithPassword({ email: data.session.user.email!, password: actual });
          if (error) throw new Error(error.code === "invalid_credentials" ? "La clave actual no es correcta." : "No se pudo cambiar la clave. Probá de nuevo.");
        }
        const { error } = await db().auth.updateUser({ password: nueva });
        if (error) {
          if (error.code === "same_password") throw new Error("La clave nueva tiene que ser distinta de la anterior.");
          if (error.code === "weak_password") throw new Error("Esa clave es muy fácil de adivinar. Probá con otra más larga.");
          throw new Error("No se pudo cambiar la clave. Probá de nuevo.");
        }
        await cambio(db().from("perfiles").update({ debe_cambiar_clave: false }).eq("id", data.session.user.id).select("id"));
        await recargar(["usuarios"]);
      },
      nuevoAcceso: async (usuarioId) => {
        const acceso = await funcionUsuarios<Acceso>({ accion: "nuevo_acceso", usuarioId });
        await recargar(["usuarios"]);
        return acceso;
      },
      asegurarDesde: async (fecha) => {
        if (!estadoRef.current.sesion || fecha >= desdeRef.current) return;
        desdeRef.current = `${mesISO(fecha)}-01`;
        await recargar(["pedidos"]);
      },

      guardarPedido: async ({ empleadoId, fecha, platoId, guarnicion, aclaracion }) => {
        const datos = { plato_id: platoId, guarnicion: guarnicion ?? null, aclaracion: aclaracion ?? null };
        const existente = estadoRef.current.pedidos.find(
          (p) => p.empleadoId === empleadoId && p.fecha === fecha && p.estado !== "cancelado",
        );
        if (existente) {
          await cambio(db().from("pedidos").update(datos).eq("id", existente.id).select("id"));
        } else {
          const empresaId = estadoRef.current.usuarios.find((u) => u.id === empleadoId)?.empresaId;
          await ok(db().from("pedidos").insert({ ...datos, empleado_id: empleadoId, empresa_id: empresaId, fecha_entrega: fecha }));
        }
        await recargar(["pedidos"]);
      },
      cancelarPedido: async (pedidoId) => {
        await cambio(db().from("pedidos").update({ estado: "cancelado" }).eq("id", pedidoId).select("id"));
        await recargar(["pedidos"]);
      },

      cambiarPlatoDeMenu: (fecha, indice, platoId) => conMenu(fecha, (ids) => ids.map((id, i) => (i === indice ? platoId : id))),
      quitarPlatoDeMenu: (fecha, indice) => conMenu(fecha, (ids) => ids.filter((_, i) => i !== indice)),
      agregarPlatoAMenu: (fecha, platoId) => conMenu(fecha, (ids) => [...ids, platoId]),
      rearmarSemana: async (lunesISO) => {
        const e = estadoRef.current;
        const hoy = aISO(new Date());
        const nuevos = armarSemana({
          lunesISO,
          platos: e.platos,
          menus: e.menus,
          cfg: e.configuracion,
          feriados: e.feriados,
          semilla: Date.now(),
          rearmar: true,
        }).filter((m) => m.fecha > hoy && esBorradorAutomatico(m));
        if (nuevos.length === 0) throw new Error("No hay días en borrador para volver a armar.");
        await guardarMenus(nuevos);
        await recargar(["menus"]);
      },
      publicarSemana: async (lunesISO, publicar) => {
        await cambio(
          db()
            .from("menus_dia")
            .update({ estado: publicar ? "publicado" : "borrador" })
            .gte("fecha", lunesISO)
            .lte("fecha", sumarDias(lunesISO, 6))
            .select("id"),
        );
        await recargar(["menus"]);
      },
      guardarEspecial: async (menu) => {
        await guardarMenus([{ ...menu, tipo: "especial" }]);
        await recargar(["menus"]);
      },
      quitarEspecial: async (fecha) => {
        const e = estadoRef.current;
        const automatico = armarSemana({
          lunesISO: lunesDe(fecha),
          platos: e.platos,
          menus: e.menus.filter((m) => m.fecha !== fecha),
          cfg: e.configuracion,
          feriados: e.feriados,
          semilla: Date.now(),
        }).find((m) => m.fecha === fecha);
        if (automatico && esDiaServicio(fecha, e.configuracion, e.feriados)) await guardarMenus([automatico]);
        else await cambio(db().from("menus_dia").delete().eq("fecha", fecha).select("id"));
        await recargar(["menus"]);
      },

      crearPlato: async (datos) => {
        const slug = datos.nombre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-");
        const fila = await ok(
          db()
            .from("platos")
            .insert({ ...filaPlato(datos), slug: `${slug}-${crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}` })
            .select("id")
            .single(),
        );
        if (datos.precio !== undefined) await guardarPrecio(fila!.id, datos.precio);
        await recargar(["platos"]);
      },
      actualizarPlato: async (id, datos) => {
        const fila = filaPlato(datos);
        if (Object.keys(fila).length > 0) await cambio(db().from("platos").update(fila).eq("id", id).select("id"));
        if ("precio" in datos && datos.precio !== estadoRef.current.platos.find((p) => p.id === id)?.precio) await guardarPrecio(id, datos.precio);
        await recargar(["platos"]);
      },
      subirFoto: async (platoId, archivo) => {
        const foto = await achicar(archivo);
        const ruta = `${platoId}/${Date.now()}.jpg`;
        const anterior = ((await ok(db().from("platos").select("foto_path").eq("id", platoId).single())) as { foto_path: string | null }).foto_path;
        const { error } = await db().storage.from("platos").upload(ruta, foto, { contentType: "image/jpeg", cacheControl: "31536000" });
        if (error) throw new Error("No se pudo subir la foto. Probá de nuevo.");
        await cambio(db().from("platos").update({ foto_path: ruta }).eq("id", platoId).select("id"));
        if (anterior) await db().storage.from("platos").remove([anterior]);
        await recargar(["platos"]);
      },

      crearEmpresa: async (datos, responsable) => {
        const { acceso } = await funcionUsuarios<{ acceso: Acceso }>({ accion: "crear_empresa", empresa: datos, responsable });
        await recargar(["empresas", "usuarios"]);
        return acceso;
      },
      actualizarEmpresa: async (id, d) => {
        await cambio(
          db()
            .from("empresas")
            .update({
              nombre: d.nombre?.trim(),
              direccion: d.direccion,
              horario_entrega: d.horarioEntrega === "" ? null : d.horarioEntrega,
              punto_entrega: d.puntoEntrega,
              contacto_nombre: d.contactoNombre,
              contacto_telefono: d.contactoTelefono,
              activa: d.activa,
            })
            .eq("id", id)
            .select("id"),
        );
        await recargar(["empresas"]);
      },

      crearEmpleados: async (_empresaId, filas) => {
        const total: ResultadoAltas = { creados: [], errores: [] };
        // La empresa la pone el servidor según quién está conectado. Se manda en tandas para no pasarse de tiempo.
        for (let i = 0; i < filas.length; i += 20) {
          const tanda = filas.slice(i, i + 20);
          try {
            const r = await funcionUsuarios<ResultadoAltas>({ accion: "crear_empleados", empleados: tanda });
            total.creados.push(...r.creados);
            total.errores.push(...r.errores);
          } catch (e) {
            // Lo ya creado no se pierde: hay que mostrar esas claves igual.
            if (total.creados.length === 0) throw e;
            total.errores.push(...filas.slice(i).map((f) => ({ nombre: f.nombre, motivo: (e as Error).message })));
            break;
          }
        }
        await recargar(["usuarios"]).catch(console.error);
        return total;
      },
      darDeBaja: async (usuarioId) => {
        await cambio(db().from("perfiles").update({ activo: false }).eq("id", usuarioId).select("id"));
        await recargar(["usuarios", "pedidos"]);
      },
      reactivar: async (usuarioId) => {
        await cambio(db().from("perfiles").update({ activo: true }).eq("id", usuarioId).select("id"));
        await recargar(["usuarios"]);
      },

      registrarIngreso: async (d) => {
        await ok(db().from("ingresos").insert({ empresa_id: d.empresaId, mes: `${d.mes}-01`, monto: d.monto, nota: d.nota ?? null }));
        await recargar(["ingresos"]);
      },
      quitarIngreso: async (id) => {
        await cambio(db().from("ingresos").delete().eq("id", id).select("id"));
        await recargar(["ingresos"]);
      },

      actualizarConfiguracion: async (d) => {
        await cambio(
          db()
            .from("configuracion")
            .update({
              hora_corte: d.horaCorte,
              hora_cambios: d.horaCambios,
              platos_por_dia: d.platosPorDia,
              dias_servicio: d.diasServicio,
              nombre_casa: d.nombreCasa,
            })
            .eq("id", 1)
            .select("id"),
        );
        await recargar(["configuracion"]);
      },
      agregarFeriado: async (f) => {
        await ok(db().from("feriados").upsert(f));
        await recargar(["feriados"]);
      },
      quitarFeriado: async (fecha) => {
        await cambio(db().from("feriados").delete().eq("fecha", fecha).select("fecha"));
        await recargar(["feriados"]);
      },
    };
  }, [iniciar, recargar]);

  const ahora = useMemo(() => new Date(reloj), [reloj]);
  const valor = useMemo<Contexto>(
    () => ({ estado, hidratado, ahora, acciones, demo: null, error, reintentar: () => void retomar() }),
    [estado, hidratado, ahora, acciones, error, retomar],
  );

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
