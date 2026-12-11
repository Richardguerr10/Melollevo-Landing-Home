/** Fechas del backend: fecha "YYYY-MM-DD" + hora "HH:MM[:SS]" en hora de Colombia. */
export const parseDateTime = (date?: string | null, time?: string | null): Date | null => {
  if (!date) return null;
  const hhmm = (time || "00:00").slice(0, 8);
  const d = new Date(`${date}T${hhmm.length === 5 ? `${hhmm}:00` : hhmm}`);
  return Number.isNaN(d.getTime()) ? null : d;
};

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
}

export const countdownParts = (target: Date | null, now: number): CountdownParts => {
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

/** "1d 12h 28m 32s" */
export const compactCountdown = (p: CountdownParts) => `${p.days}d ${p.hours}h ${p.minutes}m ${p.seconds}s`;

const weekday = new Intl.DateTimeFormat("es-CO", { weekday: "short" });
const dayMonth = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short" });
const hour = new Intl.DateTimeFormat("es-CO", { hour: "numeric", minute: "2-digit", hour12: true });

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Sáb 31 oct, 3:30 p. m." */
export const formatEventDate = (d: Date | null) => {
  if (!d) return "Por definir";
  const wd = capitalize(weekday.format(d).replace(".", ""));
  const dm = dayMonth.format(d).replace(".", "");
  return `${wd} ${dm}, ${hour.format(d).replace(/\s/g, " ")}`;
};
