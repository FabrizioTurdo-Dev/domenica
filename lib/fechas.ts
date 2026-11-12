// Utilidades de fecha. Trabajamos siempre con "yyyy-MM-dd" en hora local del navegador.
// En producción esto se calcula en America/Argentina/Buenos_Aires (ver plan técnico).

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const DIAS_CORTO = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

export function aISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function deISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function sumarDias(iso: string, n: number): string {
  const d = deISO(iso);
  d.setDate(d.getDate() + n);
  return aISO(d);
}

/** 0 = domingo … 6 = sábado */
export function diaSemana(iso: string): number {
  return deISO(iso).getDay();
}

export function lunesDe(iso: string): string {
  const dow = diaSemana(iso);
  const offset = dow === 0 ? -6 : 1 - dow;
  return sumarDias(iso, offset);
}

export function diasDeSemana(lunesISO: string, diasServicio: number[]): string[] {
  return diasServicio
    .slice()
    .sort((a, b) => a - b)
    .map((d) => sumarDias(lunesISO, d - 1));
}

export function capitalizar(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "jueves" */
export function nombreDia(iso: string) {
  return DIAS[diaSemana(iso)];
}

/** "Jue" */
export function nombreDiaCorto(iso: string) {
  return DIAS_CORTO[diaSemana(iso)];
}

export function numeroDia(iso: string) {
  return deISO(iso).getDate();
}

/** "jueves 29" */
export function diaYNumero(iso: string) {
  return `${nombreDia(iso)} ${numeroDia(iso)}`;
}

/** "Jueves 29 de octubre" */
export function fechaLarga(iso: string) {
  const d = deISO(iso);
  return `${capitalizar(DIAS[d.getDay()])} ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

/** "Jue 29/10" */
export function fechaCorta(iso: string) {
  const d = deISO(iso);
  return `${DIAS_CORTO[d.getDay()]} ${d.getDate()}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** "lunes 2 al viernes 6 de noviembre" */
export function rangoSemana(lunesISO: string, diasServicio: number[]) {
  const dias = diasDeSemana(lunesISO, diasServicio);
  const ini = deISO(dias[0]);
  const fin = deISO(dias[dias.length - 1]);
  if (ini.getMonth() === fin.getMonth()) {
    return `${DIAS[ini.getDay()]} ${ini.getDate()} al ${DIAS[fin.getDay()]} ${fin.getDate()} de ${MESES[fin.getMonth()]}`;
  }
  return `${DIAS[ini.getDay()]} ${ini.getDate()} de ${MESES[ini.getMonth()]} al ${DIAS[fin.getDay()]} ${fin.getDate()} de ${MESES[fin.getMonth()]}`;
}

/** "yyyy-MM" */
export function mesISO(iso: string) {
  return iso.slice(0, 7);
}

/** "Noviembre 2026" */
export function nombreMes(mes: string) {
  const [y, m] = mes.split("-").map(Number);
  return `${capitalizar(MESES[m - 1])} ${y}`;
}

export function sumarMeses(mes: string, n: number) {
  const [y, m] = mes.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** "11:00" → minutos desde medianoche */
export function horaAMinutos(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + (m || 0);
}

export function combinar(iso: string, hhmm: string): Date {
  const d = deISO(iso);
  const [h, m] = hhmm.split(":").map(Number);
  d.setHours(h, m || 0, 0, 0);
  return d;
}

export function horaCorta(d: Date) {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** "miércoles 28 a las 11:00" */
export function momentoLegible(d: Date) {
  return `${DIAS[d.getDay()]} ${d.getDate()} a las ${horaCorta(d)}`;
}

export function mismaFecha(a: Date, b: Date) {
  return aISO(a) === aISO(b);
}

export function idUnico(prefijo = "id") {
  return `${prefijo}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
