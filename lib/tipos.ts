// Tipos del dominio. Reflejan las tablas del plan técnico (Supabase),
// pero en este mockup viven en memoria y en localStorage.

export type Rol = "admin" | "empresa" | "empleado";

export type CategoriaPlato =
  | "carnes"
  | "pollo"
  | "pescado"
  | "cerdo"
  | "milanesas"
  | "hamburguesas"
  | "sandwiches"
  | "pastas"
  | "pizzas"
  | "tartas"
  | "tortillas"
  | "ensaladas"
  | "vegetariano";

/** Grupo que usa el armado automático para variar el menú de cada día. */
export type GrupoMenu = "proteina" | "masa" | "liviano";

export type Etiqueta = "vegetariano" | "sin-tacc" | "liviano" | "con-guarnicion" | "a-eleccion";

export interface Plato {
  id: string;
  nombre: string;
  descripcion: string;
  categoria: CategoriaPlato;
  etiquetas: Etiqueta[];
  activo: boolean;
  /** Días de la semana en que se puede ofrecer (1 = lunes … 5 = viernes). Vacío = todos. */
  diasPermitidos?: number[];
  /** Fecha ISO de la última vez que salió en un menú publicado. */
  ultimaVez?: string;
}

export interface Empresa {
  id: string;
  nombre: string;
  direccion: string;
  horarioEntrega: string; // "12:00"
  puntoEntrega: string;
  contactoNombre: string;
  contactoTelefono: string;
  activa: boolean;
}

export interface Usuario {
  id: string;
  rol: Rol;
  nombre: string;
  usuario: string; // lo que escribe para entrar (legajo o alias)
  empresaId?: string;
  telefono?: string;
  legajo?: string;
  activo: boolean;
  creadoEl: string;
}

export type TipoMenu = "automatico" | "especial";
export type EstadoMenu = "borrador" | "publicado";

export interface MenuDia {
  fecha: string; // yyyy-MM-dd (única)
  tipo: TipoMenu;
  nombre?: string; // para los especiales ("Día de la Tradición")
  estado: EstadoMenu;
  platoIds: string[];
}

export type EstadoPedido = "confirmado" | "cancelado" | "entregado";

export interface Pedido {
  id: string;
  empleadoId: string;
  empresaId: string;
  fecha: string; // yyyy-MM-dd de entrega
  platoId: string;
  guarnicion?: string;
  aclaracion?: string;
  estado: EstadoPedido;
  creadoEl: string;
  actualizadoEl: string;
}

export interface Feriado {
  fecha: string;
  motivo: string;
}

export interface Configuracion {
  horaCorte: string; // "11:00" del día de servicio anterior
  horaCambios: string; // "10:00" del día de servicio anterior
  platosPorDia: number;
  diasServicio: number[]; // 1..5
  nombreCasa: string;
}

export interface Sesion {
  usuarioId: string;
}

export interface EstadoApp {
  version: number;
  platos: Plato[];
  empresas: Empresa[];
  usuarios: Usuario[];
  menus: MenuDia[];
  pedidos: Pedido[];
  feriados: Feriado[];
  configuracion: Configuracion;
  sesion: Sesion | null;
  /** Fecha y hora simulada para la demo (ISO). null = reloj real. */
  ahoraSimulada: string | null;
  /** Contador para que "Volver a armar" dé un resultado distinto cada vez. */
  semillaArmado: number;
}
