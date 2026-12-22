import type { Empresa, EstadoApp, MenuDia, Pedido, Plato, Usuario } from "@/lib/tipos";
import { mesISO } from "@/lib/fechas";

// Consultas de solo lectura sobre el estado. En producción serían vistas o selects de Supabase.

export function platoPorId(estado: EstadoApp, id: string): Plato | undefined {
  return estado.platos.find((p) => p.id === id);
}

export function empresaPorId(estado: EstadoApp, id: string): Empresa | undefined {
  return estado.empresas.find((e) => e.id === id);
}

export function usuarioPorId(estado: EstadoApp, id: string): Usuario | undefined {
  return estado.usuarios.find((u) => u.id === id);
}

export function usuarioActual(estado: EstadoApp): Usuario | null {
  if (!estado.sesion) return null;
  return usuarioPorId(estado, estado.sesion.usuarioId) ?? null;
}

export function menuDe(estado: EstadoApp, fecha: string): MenuDia | undefined {
  return estado.menus.find((m) => m.fecha === fecha);
}

export function menuPublicado(estado: EstadoApp, fecha: string): MenuDia | undefined {
  const m = menuDe(estado, fecha);
  return m && m.estado === "publicado" && m.platoIds.length > 0 ? m : undefined;
}

export function pedidosActivosDeDia(estado: EstadoApp, fecha: string, empresaId?: string): Pedido[] {
  return estado.pedidos.filter(
    (p) => p.fecha === fecha && p.estado !== "cancelado" && (!empresaId || p.empresaId === empresaId),
  );
}

export function pedidoActivoDe(estado: EstadoApp, empleadoId: string, fecha: string): Pedido | undefined {
  return estado.pedidos.find((p) => p.empleadoId === empleadoId && p.fecha === fecha && p.estado !== "cancelado");
}

export function pedidosDeEmpleado(estado: EstadoApp, empleadoId: string): Pedido[] {
  return estado.pedidos
    .filter((p) => p.empleadoId === empleadoId && p.estado !== "cancelado")
    .sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
}

/** Cantidad a cocinar de cada plato para una fecha. */
export function produccionDeDia(estado: EstadoApp, fecha: string): { plato: Plato; cantidad: number }[] {
  const conteo = new Map<string, number>();
  for (const p of pedidosActivosDeDia(estado, fecha)) {
    conteo.set(p.platoId, (conteo.get(p.platoId) ?? 0) + 1);
  }
  return [...conteo.entries()]
    .map(([id, cantidad]) => ({ plato: platoPorId(estado, id)!, cantidad }))
    .filter((x) => x.plato)
    .sort((a, b) => b.cantidad - a.cantidad);
}

export interface Conteo {
  nombre: string;
  cantidad: number;
}

export interface PlatoCocina {
  plato: Plato;
  cantidad: number;
  /** Cuántas viandas van con cada elección. En los platos de varios gustos, cada combinación. */
  elecciones: Conteo[];
  /** Solo en los platos de varios gustos: cuántas viandas llevan cada uno. */
  porOpcion: Conteo[];
  sinElegir: number;
  aclaraciones: { id: string; texto: string; empleado: string; empresa: string }[];
}

/** Lo que hay que cocinar en un día, sumando todas las empresas. */
export function cocinaDeDia(
  estado: EstadoApp,
  fecha: string,
): { total: number; platos: PlatoCocina[]; acompanamientos: { tipo: "guarnicion" | "salsa"; conteo: Conteo[] }[] } {
  const pedidos = pedidosActivosDeDia(estado, fecha);
  const contar = (nombres: string[]): Conteo[] => {
    const mapa = new Map<string, number>();
    for (const n of nombres) mapa.set(n, (mapa.get(n) ?? 0) + 1);
    return [...mapa].map(([nombre, cantidad]) => ({ nombre, cantidad })).sort((a, b) => b.cantidad - a.cantidad || a.nombre.localeCompare(b.nombre, "es"));
  };
  // "Pollo, Carne" y "Carne, Pollo" son lo mismo: se ordena siempre igual.
  const elegidas = (p: Pedido) => (p.guarnicion ? p.guarnicion.split(", ").sort((a, b) => a.localeCompare(b, "es")) : []);

  const platos = produccionDeDia(estado, fecha).map(({ plato, cantidad }): PlatoCocina => {
    const suyos = pedidos.filter((p) => p.platoId === plato.id);
    const selecciones = suyos.map(elegidas).filter((s) => s.length > 0);
    return {
      plato,
      cantidad,
      elecciones: contar(selecciones.map((s) => s.join(", "))),
      porOpcion: (plato.maxOpciones ?? 1) > 1 ? contar(selecciones.flat()) : [],
      sinElegir: plato.opciones ? cantidad - selecciones.length : 0,
      aclaraciones: suyos
        .filter((p) => p.aclaracion)
        .map((p) => ({
          id: p.id,
          texto: p.aclaracion!,
          empleado: usuarioPorId(estado, p.empleadoId)?.nombre ?? "Empleado",
          empresa: empresaPorId(estado, p.empresaId)?.nombre ?? "",
        }))
        .sort((a, b) => a.empresa.localeCompare(b.empresa, "es") || a.empleado.localeCompare(b.empleado, "es")),
    };
  });

  const acompanamientos = (["guarnicion", "salsa"] as const)
    .map((tipo) => ({
      tipo,
      conteo: contar(pedidos.filter((p) => platoPorId(estado, p.platoId)?.opciones === tipo).flatMap(elegidas)),
    }))
    .filter((a) => a.conteo.length > 0);

  return { total: pedidos.length, platos, acompanamientos };
}

export interface GrupoEmpresa {
  empresa: Empresa;
  pedidos: { pedido: Pedido; empleado: Usuario; plato: Plato }[];
}

/** Pedidos de una fecha agrupados por empresa, con nombre de empleado y plato. */
export function pedidosPorEmpresa(estado: EstadoApp, fecha: string): GrupoEmpresa[] {
  const grupos: GrupoEmpresa[] = [];
  for (const empresa of estado.empresas.filter((e) => e.activa)) {
    const pedidos = pedidosActivosDeDia(estado, fecha, empresa.id)
      .map((pedido) => ({
        pedido,
        empleado: usuarioPorId(estado, pedido.empleadoId)!,
        plato: platoPorId(estado, pedido.platoId)!,
      }))
      .filter((x) => x.empleado && x.plato)
      .sort((a, b) => a.empleado.nombre.localeCompare(b.empleado.nombre, "es"));
    if (pedidos.length > 0) grupos.push({ empresa, pedidos });
  }
  return grupos.sort((a, b) => b.pedidos.length - a.pedidos.length);
}

export function empleadosDeEmpresa(estado: EstadoApp, empresaId: string): Usuario[] {
  return estado.usuarios
    .filter((u) => u.rol === "empleado" && u.empresaId === empresaId)
    .sort((a, b) => Number(b.activo) - Number(a.activo) || a.nombre.localeCompare(b.nombre, "es"));
}

export interface ResumenEmpresa {
  empresa: Empresa;
  viandas: number;
  empleados: number;
  /** Suma de los pagos que Doménica registró para ese mes. */
  cobrado: number;
}

/** Viandas pedidas y cobros registrados por empresa en un mes (yyyy-MM). Solo para Doménica. */
export function resumenMensual(estado: EstadoApp, mes: string): ResumenEmpresa[] {
  return estado.empresas
    .map((empresa) => {
      const del = estado.pedidos.filter((p) => p.empresaId === empresa.id && p.estado !== "cancelado" && mesISO(p.fecha) === mes);
      return {
        empresa,
        viandas: del.length,
        empleados: new Set(del.map((p) => p.empleadoId)).size,
        cobrado: estado.ingresos.filter((i) => i.empresaId === empresa.id && i.mes === mes).reduce((s, i) => s + i.monto, 0),
      };
    })
    .sort((a, b) => b.viandas - a.viandas);
}

export function viandasDelMes(estado: EstadoApp, empresaId: string, mes: string): number {
  return estado.pedidos.filter((p) => p.empresaId === empresaId && p.estado !== "cancelado" && mesISO(p.fecha) === mes).length;
}

/** Meses con al menos un pedido, del más reciente al más viejo. */
export function mesesConPedidos(estado: EstadoApp): string[] {
  return [...new Set(estado.pedidos.map((p) => mesISO(p.fecha)))].sort().reverse();
}

/** 12500 → "$ 12.500" */
export function pesos(monto: number) {
  const decimales = Number.isInteger(monto) ? 0 : 2;
  return `$ ${monto.toLocaleString("es-AR", { minimumFractionDigits: decimales, maximumFractionDigits: 2 })}`;
}

/** Lee un monto escrito a la argentina: "1.250.000,50" → 1250000.5. Devuelve undefined si no se entiende. */
export function leerPesos(texto: string): number | undefined {
  const t = texto.replace(/[$\s]/g, "");
  if (!/^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(t)) return undefined;
  return Number(t.replace(/\./g, "").replace(",", "."));
}

export function iniciales(nombre: string) {
  return nombre
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}
