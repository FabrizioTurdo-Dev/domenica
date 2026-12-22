import type { Configuracion, Empresa, EstadoApp, Feriado, MenuDia, Pedido, Usuario } from "@/lib/tipos";
import { OPCIONES_INICIALES, PLATOS_INICIALES } from "@/lib/datos/platos";
import { armarSemana } from "@/lib/armar-menu";
import { aISO, diasDeSemana, lunesDe, sumarDias } from "@/lib/fechas";
import { esDiaServicio, limitePedido } from "@/lib/horarios";

export const VERSION_DATOS = 8;

export const CONFIG_INICIAL: Configuracion = {
  horaCorte: "11:00",
  horaCambios: "10:00",
  platosPorDia: 3,
  diasServicio: [1, 2, 3, 4, 5],
  nombreCasa: "Doménica",
};

const FERIADOS: Feriado[] = [
  { fecha: "2026-12-08", motivo: "Inmaculada Concepción" },
  { fecha: "2026-12-25", motivo: "Navidad" },
  { fecha: "2027-01-01", motivo: "Año Nuevo" },
];

const EMPRESAS: Empresa[] = [
  {
    id: "emp_andreani",
    nombre: "Andreani",
    direccion: "Ruta 26 km 2, Ing. Maschwitz",
    horarioEntrega: "12:00",
    puntoEntrega: "Portería",
    contactoNombre: "Carolina Funes",
    contactoTelefono: "11 4455 7812",
    activa: true,
  },
  {
    id: "emp_plasticos",
    nombre: "Plásticos Escobar",
    direccion: "Colectora Este 1450, Escobar",
    horarioEntrega: "12:30",
    puntoEntrega: "Comedor planta 2",
    contactoNombre: "Gustavo Ledesma",
    contactoTelefono: "11 6230 9981",
    activa: true,
  },
  {
    id: "emp_lab",
    nombre: "Laboratorio Garín",
    direccion: "Av. Benavídez 3200, Garín",
    horarioEntrega: "13:00",
    puntoEntrega: "Recepción",
    contactoNombre: "Mariana Ojeda",
    contactoTelefono: "11 5587 1204",
    activa: true,
  },
];

function u(
  id: string,
  rol: Usuario["rol"],
  nombre: string,
  usuario: string,
  extra: Partial<Usuario> = {},
): Usuario {
  return { id, rol, nombre, usuario, activo: true, creadoEl: "2026-11-02T10:00:00.000Z", ...extra };
}

const USUARIOS: Usuario[] = [
  u("usr_domenica", "admin", "Doménica", "domenica"),

  u("usr_rrhh_andreani", "empresa", "Carolina Funes", "rrhh.andreani", { empresaId: "emp_andreani" }),
  u("usr_rrhh_plasticos", "empresa", "Gustavo Ledesma", "rrhh.plasticos", { empresaId: "emp_plasticos" }),
  u("usr_rrhh_lab", "empresa", "Mariana Ojeda", "rrhh.lab", { empresaId: "emp_lab" }),

  // Andreani
  u("usr_juan", "empleado", "Juan Pérez", "1021", { empresaId: "emp_andreani", telefono: "11 3344 2231", legajo: "1021" }),
  u("usr_lucia", "empleado", "Lucía Gómez", "1034", { empresaId: "emp_andreani", telefono: "11 5120 8790", legajo: "1034" }),
  u("usr_martin", "empleado", "Martín Díaz", "1040", { empresaId: "emp_andreani", telefono: "11 6677 4410", legajo: "1040" }),
  u("usr_sofia", "empleado", "Sofía Ruiz", "1052", { empresaId: "emp_andreani", telefono: "11 2209 1002", legajo: "1052" }),
  u("usr_pablo", "empleado", "Pablo Acosta", "1061", { empresaId: "emp_andreani", telefono: "11 4098 6638", legajo: "1061" }),
  u("usr_valentina", "empleado", "Valentina Medina", "1077", { empresaId: "emp_andreani", telefono: "11 5555 3301", legajo: "1077" }),
  u("usr_nicolas", "empleado", "Nicolás Benítez", "1080", { empresaId: "emp_andreani", telefono: "11 7781 2290", legajo: "1080" }),
  u("usr_romina", "empleado", "Romina Vera", "1015", {
    empresaId: "emp_andreani",
    telefono: "11 3030 5127",
    legajo: "1015",
    activo: false,
  }),

  // Plásticos Escobar
  u("usr_carlos", "empleado", "Carlos López", "carlos.lopez", { empresaId: "emp_plasticos", telefono: "11 4411 9090" }),
  u("usr_ana", "empleado", "Ana Torres", "ana.torres", { empresaId: "emp_plasticos", telefono: "11 6002 1187" }),
  u("usr_diego", "empleado", "Diego Romero", "diego.romero", { empresaId: "emp_plasticos", telefono: "11 5890 4455" }),
  u("usr_florencia", "empleado", "Florencia Paz", "florencia.paz", { empresaId: "emp_plasticos", telefono: "11 2345 6610" }),
  u("usr_tomas", "empleado", "Tomás Ibarra", "tomas.ibarra", { empresaId: "emp_plasticos", telefono: "11 7712 3098" }),

  // Laboratorio Garín
  u("usr_laura", "empleado", "Laura Sosa", "laura.sosa", { empresaId: "emp_lab", telefono: "11 4567 8001" }),
  u("usr_ezequiel", "empleado", "Ezequiel Ríos", "ezequiel.rios", { empresaId: "emp_lab", telefono: "11 3399 2277" }),
  u("usr_camila", "empleado", "Camila Herrera", "camila.herrera", { empresaId: "emp_lab", telefono: "11 6688 0145" }),
];

const ACLARACIONES = ["sin cebolla", "sin sal", "bien cocido", "sin tomate", "poca salsa", "sin queso"];

function rngSimple(semilla: number) {
  let s = semilla >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Arma el estado inicial de la demo relativo a la fecha "ahora". */
export function crearEstadoInicial(ahora: Date): EstadoApp {
  const cfg = CONFIG_INICIAL;
  const hoy = aISO(ahora);
  const lunesActual = lunesDe(hoy);
  const platos = PLATOS_INICIALES.map((p) => ({ ...p }));

  // Menús: 2 semanas anteriores + esta semana (publicadas) y la próxima (borrador).
  let menus: MenuDia[] = [];
  for (const offset of [-14, -7, 0]) {
    const lunes = sumarDias(lunesActual, offset);
    const nuevos = armarSemana({ lunesISO: lunes, platos, menus, cfg, feriados: FERIADOS, semilla: 1 });
    menus = [...menus.filter((m) => !nuevos.some((n) => n.fecha === m.fecha)), ...nuevos.map((m) => ({ ...m, estado: "publicado" as const }))];
  }

  // Un menú especial: el primer día de esta semana que todavía está abierto para pedir
  // (o el miércoles de la semana próxima si ya no queda ninguno).
  const diasEstaSemana = diasDeSemana(lunesActual, cfg.diasServicio);
  const candidatoEspecial =
    diasEstaSemana.find((d) => d > sumarDias(hoy, 1) && esDiaServicio(d, cfg, FERIADOS)) ?? sumarDias(lunesActual, 9);
  const especial: MenuDia = {
    fecha: candidatoEspecial,
    tipo: "especial",
    nombre: "Día de pizzas y empanadas",
    estado: candidatoEspecial <= sumarDias(lunesActual, 4) ? "publicado" : "borrador",
    platoIds: ["pizza-individual-napolitana", "empanadas-x-4-a-eleccion", "ensalada-caesar"],
  };
  menus = [...menus.filter((m) => m.fecha !== especial.fecha), especial];

  const proxima = sumarDias(lunesActual, 7);
  const borradores = armarSemana({ lunesISO: proxima, platos, menus, cfg, feriados: FERIADOS, semilla: 1 });
  menus = [...menus.filter((m) => !borradores.some((n) => n.fecha === m.fecha)), ...borradores];
  menus.sort((a, b) => (a.fecha < b.fecha ? -1 : 1));

  // Pedidos de ejemplo: días pasados entregados, días próximos confirmados.
  const rng = rngSimple(20261112);
  const pedidos: Pedido[] = [];
  const empleadosActivos = USUARIOS.filter((x) => x.rol === "empleado" && x.activo);
  const menusPublicados = menus.filter((m) => m.estado === "publicado" && m.platoIds.length > 0);

  for (const menu of menusPublicados) {
    const esPasado = menu.fecha < hoy;
    const esHoy = menu.fecha === hoy;
    const yaCerro = ahora.getTime() >= limitePedido(menu.fecha, cfg, FERIADOS).getTime();
    for (const emp of empleadosActivos) {
      // Juan (usuario demo) pide casi siempre; el resto, la mayoría de los días.
      const probabilidad = emp.id === "usr_juan" ? 0.9 : 0.65;
      if (rng() > probabilidad) continue;
      const platoId = menu.platoIds[Math.floor(rng() * menu.platoIds.length)];
      const conAclaracion = rng() < 0.2;
      const plato = platos.find((p) => p.id === platoId);
      const lista = plato?.opciones ? OPCIONES_INICIALES[plato.opciones] : [];
      const inicio = Math.floor(rng() * lista.length);
      // Unos pocos se olvidan de elegir, como va a pasar en la realidad.
      const eligio = rng() < 0.92;
      const guarnicion = eligio ? Array.from({ length: Math.min(plato?.maxOpciones ?? 0, lista.length) }, (_, i) => lista[(inicio + i) % lista.length]).join(", ") : "";
      pedidos.push({
        id: `ped_${menu.fecha}_${emp.id}`,
        empleadoId: emp.id,
        empresaId: emp.empresaId!,
        fecha: menu.fecha,
        platoId,
        guarnicion: guarnicion || undefined,
        aclaracion: conAclaracion ? ACLARACIONES[Math.floor(rng() * ACLARACIONES.length)] : undefined,
        estado: esPasado ? "entregado" : esHoy && yaCerro ? "confirmado" : "confirmado",
        creadoEl: new Date(limitePedido(menu.fecha, cfg, FERIADOS).getTime() - 3 * 3600_000).toISOString(),
        actualizadoEl: new Date(limitePedido(menu.fecha, cfg, FERIADOS).getTime() - 3 * 3600_000).toISOString(),
      });
    }
  }

  // Asegurar que Juan tenga pedido para el próximo día pedible con una aclaración visible.
  const proximoPedibleJuan = menusPublicados.find((m) => m.fecha > hoy && ahora.getTime() < limitePedido(m.fecha, cfg, FERIADOS).getTime());
  if (proximoPedibleJuan) {
    const idx = pedidos.findIndex((p) => p.empleadoId === "usr_juan" && p.fecha === proximoPedibleJuan.fecha);
    const base: Pedido = {
      id: `ped_${proximoPedibleJuan.fecha}_usr_juan`,
      empleadoId: "usr_juan",
      empresaId: "emp_andreani",
      fecha: proximoPedibleJuan.fecha,
      platoId: proximoPedibleJuan.platoIds[0],
      aclaracion: "sin cebolla",
      estado: "confirmado",
      creadoEl: ahora.toISOString(),
      actualizadoEl: ahora.toISOString(),
    };
    if (idx >= 0) pedidos[idx] = base;
    else pedidos.push(base);
  }

  return {
    version: VERSION_DATOS,
    platos,
    opciones: OPCIONES_INICIALES,
    empresas: EMPRESAS,
    usuarios: USUARIOS,
    menus,
    pedidos,
    ingresos: [],
    feriados: FERIADOS,
    configuracion: cfg,
    sesion: null,
    ahoraSimulada: null,
    semillaArmado: 1,
  };
}
