/**
 * Formatos del panel de puja: pesos colombianos y fechas en hora de Bogotá.
 */
const TZ = "America/Bogota";

const integer = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });

/** "3.000.000" */
export const formatThousands = (value: number) => integer.format(Math.max(0, Math.round(value)));

/** "$ 3.000.000" (con espacio, como en el diseño). */
export const formatCop = (value: number) => `$ ${formatThousands(value)}`;

/** "$3.000.000" (precio grande, sin espacio). */
export const formatCopTight = (value: number) => `$${formatThousands(value)}`;

/** Solo dígitos → número (los separadores de miles se ignoran). */
export const parseDigits = (text: string) => {
  const digits = text.replace(/\D/g, "");
  return digits ? Number(digits) : 0;
};

/**
 * ISO del API. Las fechas naive del backend (sin zona) están en hora de Bogotá
 * (UTC-5, sin horario de verano): se les añade el desfase para no depender de la
 * zona del navegador.
 */
export const parseApiDate = (value?: string | null): Date | null => {
  if (!value) return null;
  // Python manda microsegundos (6 dígitos): JS solo garantiza milisegundos.
  const trimmed = value.trim().replace(" ", "T").replace(/(\.\d{3})\d+/, "$1");
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(trimmed);
  const d = new Date(hasZone ? trimmed : `${trimmed}${/T\d{2}:\d{2}$/.test(trimmed) ? ":00" : ""}-05:00`);
  return Number.isNaN(d.getTime()) ? null : d;
};

const weekday = new Intl.DateTimeFormat("es-CO", { weekday: "short", timeZone: TZ });
const dayMonth = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", timeZone: TZ });
const hour = new Intl.DateTimeFormat("es-CO", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: TZ });

const clean = (s: string) => s.replace(/\./g, "").replace(/\sde\s/g, " ").replace(/\s+/g, " ").trim();

/** "3:30 p. m." */
export const formatHour = (d: Date) => hour.format(d).replace(/\s+/g, " ");

/** "sáb 31 oct, 3:30 p. m." */
export const formatShortDate = (d: Date | null) =>
  d ? `${clean(weekday.format(d))} ${clean(dayMonth.format(d))}, ${formatHour(d)}` : "por definir";

export interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
}

export const countdown = (target: Date | null, now: number): Countdown => {
  const totalMs = target ? Math.max(0, target.getTime() - now) : 0;
  const s = Math.floor(totalMs / 1000);
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
    totalMs,
  };
};

export const pad2 = (n: number) => String(n).padStart(2, "0");

/** Fecha para Google Calendar: 20261031T203000Z */
export const calendarStamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
