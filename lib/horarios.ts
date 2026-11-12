import type { Configuracion, Feriado } from "@/lib/tipos";
import { combinar, diaSemana, momentoLegible, sumarDias, aISO } from "@/lib/fechas";

// Reglas de horario de corte (ver "Reglas de negocio" del plan técnico):
// - Se pide hasta la hora de corte (11:00) del día de servicio ANTERIOR a la entrega.
//   Para un lunes, el corte es el viernes (se saltan fines de semana y feriados).
// - Se cambia o cancela hasta la hora de cambios (10:00) de ese mismo día anterior.

export type EstadoDia = "abierto" | "proximo" | "cerrado" | "sin-servicio" | "sin-menu";

export function esFeriado(iso: string, feriados: Feriado[]) {
  return feriados.some((f) => f.fecha === iso);
}

export function esDiaServicio(iso: string, cfg: Configuracion, feriados: Feriado[]) {
  const dow = diaSemana(iso);
  return cfg.diasServicio.includes(dow) && !esFeriado(iso, feriados);
}

export function diaServicioAnterior(iso: string, cfg: Configuracion, feriados: Feriado[]): string {
  let d = sumarDias(iso, -1);
  let intentos = 0;
  while (!esDiaServicio(d, cfg, feriados) && intentos < 14) {
    d = sumarDias(d, -1);
    intentos++;
  }
  return d;
}

export function limitePedido(iso: string, cfg: Configuracion, feriados: Feriado[]): Date {
  return combinar(diaServicioAnterior(iso, cfg, feriados), cfg.horaCorte);
}

export function limiteCambios(iso: string, cfg: Configuracion, feriados: Feriado[]): Date {
  return combinar(diaServicioAnterior(iso, cfg, feriados), cfg.horaCambios);
}

export function puedePedir(iso: string, ahora: Date, cfg: Configuracion, feriados: Feriado[]) {
  return esDiaServicio(iso, cfg, feriados) && ahora.getTime() < limitePedido(iso, cfg, feriados).getTime();
}

export function puedeCambiar(iso: string, ahora: Date, cfg: Configuracion, feriados: Feriado[]) {
  return ahora.getTime() < limiteCambios(iso, cfg, feriados).getTime();
}

export function estadoDia(
  iso: string,
  ahora: Date,
  cfg: Configuracion,
  feriados: Feriado[],
  tieneMenuPublicado: boolean,
): EstadoDia {
  if (!esDiaServicio(iso, cfg, feriados)) return "sin-servicio";
  if (!tieneMenuPublicado) return "sin-menu";
  const limite = limitePedido(iso, cfg, feriados);
  if (ahora.getTime() >= limite.getTime()) return "cerrado";
  if (aISO(limite) === aISO(ahora)) return "proximo";
  return "abierto";
}

export function textoLimitePedido(iso: string, cfg: Configuracion, feriados: Feriado[]) {
  return momentoLegible(limitePedido(iso, cfg, feriados));
}

export function textoLimiteCambios(iso: string, cfg: Configuracion, feriados: Feriado[]) {
  return momentoLegible(limiteCambios(iso, cfg, feriados));
}

/** Próximo día de servicio a partir de una fecha (incluida). */
export function proximoDiaServicio(iso: string, cfg: Configuracion, feriados: Feriado[]): string {
  let d = iso;
  let intentos = 0;
  while (!esDiaServicio(d, cfg, feriados) && intentos < 14) {
    d = sumarDias(d, 1);
    intentos++;
  }
  return d;
}

/** Primera fecha para la que todavía se puede pedir. */
export function primerDiaPedible(ahora: Date, cfg: Configuracion, feriados: Feriado[]): string {
  let d = sumarDias(aISO(ahora), 1);
  let intentos = 0;
  while (!puedePedir(d, ahora, cfg, feriados) && intentos < 14) {
    d = sumarDias(d, 1);
    intentos++;
  }
  return d;
}
