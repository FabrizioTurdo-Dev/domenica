import type { CategoriaPlato, Etiqueta, Plato, TipoOpcion } from "@/lib/tipos";

// Catálogo cargado desde la carta de Doménica (documento "DOMENICA - VIANDAS").
// Las descripciones son orientativas para el mockup: Doménica las ajusta desde el panel.

type Fila = [
  nombre: string,
  descripcion: string,
  categoria: CategoriaPlato,
  etiquetas?: Etiqueta[],
  diasPermitidos?: number[],
];

const G: Etiqueta = "con-guarnicion";
const V: Etiqueta = "vegetariano";

const filas: Fila[] = [
  // Tortillas y omelettes
  ["Tortilla de papas", "Tortilla casera de papa y cebolla, dorada en sartén.", "tortillas", [G, V]],
  ["Tortilla de verdura", "Tortilla de acelga y espinaca con huevo.", "tortillas", [G, V]],
  ["Tortilla rellena napolitana", "Tortilla de papas rellena con jamón, queso y tomate.", "tortillas", [G]],
  ["Omelette de jamón y queso", "Omelette esponjoso relleno de jamón cocido y queso.", "tortillas", [G]],
  ["Omelette de verdura", "Omelette con espinaca salteada y queso.", "tortillas", [G, V]],

  // Rolls y bombas
  ["Bomba de papa", "Bomba de puré de papa rellena de carne, empanada y frita.", "carnes", [G]],
  ["Roll de pollo", "Arrollado de pollo relleno, horneado y fileteado.", "pollo", [G]],
  ["Roll de vegetales", "Arrollado relleno de vegetales salteados y queso.", "vegetariano", [G, V]],
  [
    "Tortugón",
    "Hamburguesa con jamón, queso y tomate envuelta en masa, al horno.",
    "hamburguesas",
    [G],
  ],

  // Tartas, tartines y empanadas
  ["Tarta de jamón, queso y tomate", "Masa casera con jamón cocido, queso y rodajas de tomate.", "tartas", [G]],
  ["Tarta de verdura", "Tarta de acelga con huevo y queso.", "tartas", [G, V]],
  [
    "Tartines x 2 a elección",
    "Dos tartines a elección: verdura, berenjena, brócoli, zapallitos, calabaza, humita, queso y cebolla, caprese o jamón y queso.",
    "tartas",
    [G, "a-eleccion"],
  ],
  [
    "Empanadas x 4 a elección",
    "Cuatro empanadas a elección: carne, pollo, jamón y queso, verdura, jamón y roquefort o queso y cebolla.",
    "tartas",
    ["a-eleccion"],
  ],

  // Pasteles
  ["Pastel de papas", "Carne picada condimentada cubierta con puré de papas gratinado.", "carnes"],
  ["Pastel de pollo y calabaza", "Pollo desmenuzado cubierto con puré de calabaza al horno.", "pollo"],

  // Pollo
  ["Pata muslo al horno", "Pata muslo de pollo dorada al horno con hierbas.", "pollo", [G]],
  ["Pechuga grillada", "Pechuga de pollo a la plancha, jugosa y liviana.", "pollo", [G, "liviano"]],
  ["Suprema de pollo", "Suprema de pollo empanada, crocante por fuera.", "milanesas", [G]],
  ["Suprema napolitana", "Suprema con salsa de tomate, jamón y queso gratinado.", "milanesas", [G]],
  ["Suprema a la suiza", "Suprema cubierta con salsa blanca y queso gratinado.", "milanesas", [G]],

  // Pescado
  [
    "Filet de merluza",
    "Filet de merluza rebozado o a la plancha. Solo martes y jueves.",
    "pescado",
    [G],
    [2, 4],
  ],

  // Ternera
  ["Ternera del día", "Corte de ternera guisado o al horno según el día.", "carnes", [G]],
  ["Bife", "Bife de ternera a la plancha.", "carnes", [G]],
  ["Ternera a la napolitana", "Ternera con salsa de tomate, jamón y queso gratinado.", "carnes", [G]],
  ["Ternera al verdeo", "Ternera en salsa cremosa de cebolla de verdeo.", "carnes", [G]],

  // Cerdo
  ["Cerdo del día", "Corte de cerdo al horno según el día.", "cerdo", [G]],
  ["Cerdo a la mostaza", "Bondiola de cerdo en salsa de mostaza y miel.", "cerdo", [G]],
  ["Cerdo a la barbacoa", "Cerdo glaseado con salsa barbacoa casera.", "cerdo", [G]],

  // Wok
  ["Wok de vegetales", "Vegetales de estación salteados al wok con salsa de soja.", "vegetariano", [V, "liviano"]],
  ["Wok de vegetales con carne", "Vegetales salteados al wok con tiras de carne.", "carnes", ["liviano"]],

  // Milanesas
  ["Milanesa de ternera", "Milanesa de ternera clásica, empanada a mano.", "milanesas", [G]],
  ["Milanesa napolitana", "Milanesa con salsa de tomate, jamón y queso gratinado.", "milanesas", [G]],
  ["Milanesa a caballo", "Milanesa de ternera con dos huevos fritos.", "milanesas", [G]],
  ["Milanesa de berenjena", "Rodajas de berenjena empanadas al horno.", "vegetariano", [G, V]],
  ["Milanesa de berenjena napolitana", "Milanesa de berenjena con salsa, tomate y queso.", "vegetariano", [G, V]],
  [
    "Medallones gratinados de quinoa y vegetales",
    "Medallones de quinoa y vegetales gratinados con queso.",
    "vegetariano",
    [G, V, "liviano"],
  ],

  // Sándwiches
  ["Sándwich de milanesa de ternera completo", "Pan casero, milanesa, lechuga, tomate, jamón, queso y huevo.", "sandwiches", [G]],
  ["Sándwich de milanesa de pollo completo", "Pan casero, suprema, lechuga, tomate, jamón, queso y huevo.", "sandwiches", [G]],
  ["Sándwich de ternera completo", "Pan casero con ternera, lechuga, tomate, queso y huevo.", "sandwiches", [G]],

  // Hamburguesas
  ["Hamburguesa con cheddar", "Hamburguesa casera con queso cheddar en pan de papa.", "hamburguesas", [G]],
  ["Hamburguesa completa", "Hamburguesa casera con lechuga, tomate, jamón, queso y huevo.", "hamburguesas", [G]],
  [
    "Hamburguesa de quinoa",
    "Medallón de quinoa con rúcula, queso y tomate en pan de papa.",
    "hamburguesas",
    [G, V],
  ],
  ["Hamburguesa Caesar", "Hamburguesa con lechuga, parmesano y aderezo Caesar.", "hamburguesas", [G]],

  // Pizzas
  ["Pizza individual muzzarella", "Pizza individual de masa casera con muzzarella.", "pizzas", [V]],
  ["Pizza individual napolitana", "Pizza individual con muzzarella, tomate y ajo.", "pizzas", [V]],
  ["Pizza individual jamón y huevo", "Pizza individual con muzzarella, jamón y huevo.", "pizzas"],

  // Pastas
  ["Ravioles con salsa", "Ravioles caseros con salsa a elección: fileto, mixta, rosa, blanca o bolognesa.", "pastas", ["a-eleccion"]],
  ["Ñoquis con salsa", "Ñoquis de papa caseros con salsa a elección.", "pastas", ["a-eleccion"]],
  ["Canelones de verdura", "Canelones de acelga y ricota con salsa a elección.", "pastas", [V, "a-eleccion"]],
  ["Canelones de jamón, queso y ricota", "Canelones rellenos de jamón, queso y ricota con salsa.", "pastas", ["a-eleccion"]],
  ["Crepes de calabaza", "Crepes rellenos de calabaza con salsa a elección.", "pastas", [V, "a-eleccion"]],
  ["Fideos con salsa", "Fideos con salsa a elección: fileto, mixta, rosa, blanca o bolognesa.", "pastas", ["a-eleccion"]],

  // Ensaladas
  [
    "Ensalada hasta 6 ingredientes",
    "Ensalada armada a gusto con hasta 6 ingredientes de la lista.",
    "ensaladas",
    [V, "liviano", "a-eleccion"],
  ],
  [
    "Ensalada de pollo",
    "Pollo grillado con 4 ingredientes a elección.",
    "ensaladas",
    ["liviano", "a-eleccion"],
  ],
  ["Ensalada Caesar", "Lechuga, pollo, crutones, parmesano y aderezo Caesar.", "ensaladas", ["liviano"]],
];

function slug(nombre: string) {
  return nombre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const CON_SALSA = ["ravioles-con-salsa", "noquis-con-salsa", "fideos-con-salsa", "canelones-de-verdura", "canelones-de-jamon-queso-y-ricota", "crepes-de-calabaza"];

function opcionesDe(id: string, etiquetas: Etiqueta[]): { opciones?: TipoOpcion; maxOpciones?: number } {
  if (id.startsWith("empanadas")) return { opciones: "empanada", maxOpciones: 4 };
  if (id.startsWith("tartines")) return { opciones: "tartin", maxOpciones: 2 };
  if (id === "ensalada-hasta-6-ingredientes") return { opciones: "ingrediente", maxOpciones: 6 };
  if (id === "ensalada-de-pollo") return { opciones: "ingrediente", maxOpciones: 4 };
  if (CON_SALSA.includes(id)) return { opciones: "salsa", maxOpciones: 1 };
  if (etiquetas.includes("con-guarnicion")) return { opciones: "guarnicion", maxOpciones: 1 };
  return {};
}

export const PLATOS_INICIALES: Plato[] = filas.map(
  ([nombre, descripcion, categoria, etiquetas = [], diasPermitidos]) => ({
    id: slug(nombre),
    nombre,
    descripcion,
    categoria,
    etiquetas,
    activo: true,
    ...opcionesDe(slug(nombre), etiquetas),
    ...(diasPermitidos ? { diasPermitidos } : {}),
  }),
);

export const GUARNICIONES = [
  "Puré de papas",
  "Puré de calabaza",
  "Puré mixto",
  "Papas al horno",
  "Papas rústicas",
  "Papas fritas",
  "Arroz blanco",
  "Ensalada",
] as const;

export const INGREDIENTES_ENSALADA = [
  "Lechuga",
  "Tomate",
  "Zanahoria",
  "Remolacha",
  "Cherry",
  "Rúcula",
  "Choclo",
  "Repollo blanco",
  "Repollo colorado",
  "Cebolla",
  "Arroz",
  "Lentejas",
  "Garbanzos",
  "Huevo",
  "Queso parmesano",
] as const;

export const SALSAS = ["Fileto", "Mixta", "Rosa", "Blanca", "Bolognesa"] as const;

export const TARTINES = [
  "Verdura",
  "Berenjena y tomates asados",
  "Brócoli",
  "Zapallitos",
  "Calabaza",
  "Humita",
  "Queso y cebolla",
  "Caprese",
  "Jamón y queso",
] as const;

export const EMPANADAS = [
  "Carne",
  "Pollo",
  "Jamón y queso",
  "Verdura",
  "Jamón y roquefort",
  "Queso y cebolla",
] as const;

export const OPCIONES_INICIALES: Record<TipoOpcion, readonly string[]> = {
  guarnicion: GUARNICIONES,
  salsa: SALSAS,
  empanada: EMPANADAS,
  tartin: TARTINES,
  ingrediente: INGREDIENTES_ENSALADA,
};

export const TITULO_OPCIONES: Record<TipoOpcion, string> = {
  guarnicion: "Guarnición",
  salsa: "Salsa",
  empanada: "Gustos de las empanadas",
  tartin: "Gustos de los tartines",
  ingrediente: "Ingredientes",
};

export const CATEGORIAS: Record<CategoriaPlato, { nombre: string; grupo: "proteina" | "masa" | "liviano" }> = {
  carnes: { nombre: "Carnes", grupo: "proteina" },
  pollo: { nombre: "Pollo", grupo: "proteina" },
  pescado: { nombre: "Pescado", grupo: "proteina" },
  cerdo: { nombre: "Cerdo", grupo: "proteina" },
  milanesas: { nombre: "Milanesas y supremas", grupo: "proteina" },
  hamburguesas: { nombre: "Hamburguesas", grupo: "proteina" },
  sandwiches: { nombre: "Sándwiches", grupo: "proteina" },
  pastas: { nombre: "Pastas", grupo: "masa" },
  pizzas: { nombre: "Pizzas", grupo: "masa" },
  tartas: { nombre: "Tartas y empanadas", grupo: "masa" },
  tortillas: { nombre: "Tortillas y omelettes", grupo: "liviano" },
  ensaladas: { nombre: "Ensaladas", grupo: "liviano" },
  vegetariano: { nombre: "Vegetariano", grupo: "liviano" },
};

export const ETIQUETAS: Record<Etiqueta, string> = {
  vegetariano: "Vegetariano",
  "sin-tacc": "Sin TACC",
  liviano: "Liviano",
  "con-guarnicion": "Con guarnición",
  "a-eleccion": "A elección",
};
