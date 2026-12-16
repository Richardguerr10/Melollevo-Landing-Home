import { compactCountdown, countdownParts } from "@/shared/lib/dates";
import { formatKm } from "@/shared/lib/format";
import type { AuctionInfo, DocumentKind, VehicleSpecs } from "@/shared/api/types/landing";

/** Fecha ISO del API → Date (null si viene vacía o inválida). */
export const parseIso = (value?: string | null): Date | null => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

export type AuctionPhase = "opens" | "closes" | "ended";

/**
 * Fase del reloj de la subasta: "Abre en" (programada / en transición), "Cierra
 * en" (en línea) o finalizada. Si la fecha ya pasó y el estado aún no cambió, no
 * se inventa una cuenta: queda en 0.
 */
export const auctionClock = (auction: AuctionInfo, now: number) => {
  const startAt = parseIso(auction.start);
  const endAt = parseIso(auction.end);
  let phase: AuctionPhase;
  if (auction.status === "finalizada") phase = "ended";
  else if (auction.status === "en_linea") phase = endAt && endAt.getTime() <= now ? "ended" : "closes";
  else phase = "opens";
  const target = phase === "opens" ? startAt : phase === "closes" ? endAt : null;
  const parts = countdownParts(target, now);
  return { phase, startAt, endAt, parts, label: compactCountdown(parts) };
};

const integer = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });

const text = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  return s ? s : null;
};

/** Filas de la ficha técnica; las que no tienen dato no se muestran. */
export const specRows = (s: VehicleSpecs): [string, string][] => {
  const doors = text(s.doors) && text(s.doors) !== "0" ? text(s.doors) : null;
  const passengers = text(s.passengers) && text(s.passengers) !== "0" ? text(s.passengers) : null;
  const doorsPassengers =
    doors && passengers
      ? `${doors} / ${passengers}`
      : doors
        ? `${doors} puertas`
        : passengers
          ? `${passengers} pasajeros`
          : null;
  const rows: [string, string | null][] = [
    ["Marca", text(s.brand)],
    ["Línea", text(s.line)],
    ["Modelo (año)", text(s.model_year)],
    ["Kilometraje", s.mileage !== null && s.mileage !== undefined ? formatKm(s.mileage) : null],
    ["Estado", text(s.condition)],
    ["Tipo de vehículo", text(s.vehicle_class)],
    ["Carrocería", text(s.body_type)],
    ["Color", text(s.color)],
    ["Motorización / Combustible", text(s.fuel_type)],
    ["Cilindraje", s.engine_cc ? `${integer.format(s.engine_cc)} cc` : null],
    ["Transmisión", text(s.transmission)],
    ["Tracción", text(s.traction)],
    ["Servicio", text(s.service_type)],
    ["Ciudad de matrícula", text(s.registration_city)],
    ["Último dígito de placa", text(s.plate_digit)],
    ["Puertas / pasajeros", doorsPassengers],
  ];
  return rows.filter((r): r is [string, string] => r[1] !== null);
};

export const DOCUMENT_KIND_LABEL: Record<DocumentKind, string> = {
  policy: "Bases de la subasta",
  appraisal: "Peritaje",
  other: "Documento",
};

/** "hace 2 h", "hace 3 d", "12 dic 2026". */
export const relativeTime = (iso: string, now = Date.now()) => {
  const d = parseIso(iso);
  if (!d) return "";
  const s = Math.max(0, Math.floor((now - d.getTime()) / 1000));
  if (s < 60) return "hace un momento";
  const m = Math.floor(s / 60);
  if (m < 60) return `hace ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `hace ${h} h`;
  const days = Math.floor(h / 24);
  if (days < 30) return days === 1 ? "hace 1 día" : `hace ${days} días`;
  return d.toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" }).replace(".", "");
};

/** "Ana María Pérez" → "AP". */
export const initials = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = words[0][0] ?? "";
  const last = words.length > 1 ? (words[words.length - 1][0] ?? "") : "";
  return (first + last).toUpperCase();
};

/** "TOYOTA LAND CRUISER 2015" → "Toyota Land Cruiser 2015" (migas de pan y título de la pestaña). */
export const titleCase = (s: string) => s.toLowerCase().replace(/(^|[\s-])\S/g, c => c.toUpperCase());

/** URL actual, para volver aquí después del login en el front principal. */
export const currentPath = () => `${window.location.pathname}${window.location.search}`;
