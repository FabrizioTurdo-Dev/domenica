import type { Configuracion, Feriado, GrupoMenu, MenuDia, Plato } from "@/lib/tipos";
import { CATEGORIAS } from "@/lib/datos/platos";
import { diasDeSemana, diaSemana, sumarDias } from "@/lib/fechas";
import { esDiaServicio } from "@/lib/horarios";

// Armado automático del menú semanal (ver "Reglas de negocio · 2" del plan técnico).
// Para cada día elige `platosPorDia` platos activos:
//   1. no repite un plato dentro de la misma semana;
//   2. evita platos servidos en las 2 semanas anteriores;
//   3. varía los grupos en el día (una proteína, una masa/pasta, una opción liviana o vegetariana);
//   4. entre los que quedan, prioriza los que hace más tiempo no salen.
// El orden es determinístico según la semana y una semilla, así "Volver a armar" cambia el resultado.

function rngDesde(semillaTexto: string) {
  let h = 1779033703 ^ semillaTexto.length;
  for (let i = 0; i < semillaTexto.length; i++) {
    h = Math.imul(h ^ semillaTexto.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ORDEN_GRUPOS: GrupoMenu[] = ["proteina", "masa", "liviano"];

export function grupoDe(plato: Plato): GrupoMenu {
  return CATEGORIAS[plato.categoria].grupo;
}

/** Última fecha en que cada plato salió en algún menú (borrador o publicado). */
export function ultimaVezPorPlato(menus: MenuDia[]): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const m of menus) {
    for (const id of m.platoIds) {
      const prev = mapa.get(id);
      if (!prev || m.fecha > prev) mapa.set(id, m.fecha);
    }
  }
  return mapa;
}

interface Opciones {
  lunesISO: string;
  platos: Plato[];
  menus: MenuDia[];
  cfg: Configuracion;
  feriados: Feriado[];
  semilla: number;
  /** Si es true, vuelve a armar los días automáticos aunque ya tengan borrador. Los especiales nunca se tocan. */
  rearmar?: boolean;
}

export function armarSemana({ lunesISO, platos, menus, cfg, feriados, semilla, rearmar }: Opciones): MenuDia[] {
  const rng = rngDesde(`${lunesISO}#${semilla}`);
  const dias = diasDeSemana(lunesISO, cfg.diasServicio).filter((d) => esDiaServicio(d, cfg, feriados));

  // Menús de otras semanas (para la regla de las 2 semanas anteriores y la antigüedad).
  const inicioVentana = sumarDias(lunesISO, -14);
  const menusExternos = menus.filter((m) => m.fecha < lunesISO || m.fecha > sumarDias(lunesISO, 6));
  const recientes = new Set(
    menusExternos.filter((m) => m.fecha >= inicioVentana && m.fecha < lunesISO).flatMap((m) => m.platoIds),
  );
  const ultimaVez = ultimaVezPorPlato(menusExternos);

  const existentes = new Map(menus.filter((m) => m.fecha >= lunesISO && m.fecha <= sumarDias(lunesISO, 6)).map((m) => [m.fecha, m]));
  const usadosSemana = new Set<string>();
  const resultado: MenuDia[] = [];

  // Los especiales, los publicados y, si no se rearma, los ya existentes fijan platos que no se repiten en la semana.
  for (const d of dias) {
    const ex = existentes.get(d);
    if (ex && (ex.tipo === "especial" || ex.estado === "publicado" || !rearmar)) {
      ex.platoIds.forEach((id) => usadosSemana.add(id));
    }
  }

  const activos = platos.filter((p) => p.activo);

  for (const fecha of dias) {
    const ex = existentes.get(fecha);
    if (ex && (ex.tipo === "especial" || ex.estado === "publicado" || !rearmar)) {
      resultado.push(ex);
      continue;
    }

    const dow = diaSemana(fecha);
    const elegidos: string[] = [];

    const elegir = (grupo: GrupoMenu | null, relajarRecientes: boolean, soloVegetariano: boolean) => {
      const candidatos = activos.filter((p) => {
        if (elegidos.includes(p.id) || usadosSemana.has(p.id)) return false;
        if (p.diasPermitidos && !p.diasPermitidos.includes(dow)) return false;
        if (grupo && grupoDe(p) !== grupo) return false;
        if (soloVegetariano && !p.etiquetas.includes("vegetariano")) return false;
        if (!relajarRecientes && recientes.has(p.id)) return false;
        return true;
      });
      if (candidatos.length === 0) return null;
      // Prioridad: hace más tiempo que no sale (sin registro = máxima prioridad), con azar entre empates.
      const puntuados = candidatos.map((p) => ({
        p,
        ultima: ultimaVez.get(p.id) ?? "0000-00-00",
        azar: rng(),
      }));
      puntuados.sort((a, b) => (a.ultima < b.ultima ? -1 : a.ultima > b.ultima ? 1 : a.azar - b.azar));
      // Tomamos entre los 4 más "viejos" al azar para que no sea siempre el mismo orden.
      const tope = Math.min(4, puntuados.length);
      return puntuados[Math.floor(rng() * tope)].p;
    };

    for (let i = 0; i < cfg.platosPorDia; i++) {
      const grupo = ORDEN_GRUPOS[i % ORDEN_GRUPOS.length];
      const quiereVegetariano = grupo === "liviano";
      const plato =
        elegir(grupo, false, quiereVegetariano) ??
        elegir(grupo, true, quiereVegetariano) ??
        elegir(grupo, false, false) ??
        elegir(grupo, true, false) ??
        elegir(null, false, false) ??
        elegir(null, true, false);
      if (plato) {
        elegidos.push(plato.id);
        usadosSemana.add(plato.id);
      }
    }

    resultado.push({ fecha, tipo: "automatico", estado: "borrador", platoIds: elegidos });
  }

  return resultado;
}
