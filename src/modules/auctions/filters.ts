import { formatCount, formatPrice } from "@/shared/lib/format";
import type { OnlineVehiclesQuery } from "@/shared/api/types/api";

/**
 * Filtros del listado de subastas. Todos se resuelven en el backend
 * (GET /auctionsvehicles/vehicles/online), que acepta un solo valor por campo:
 * por eso cada grupo es de selección única.
 *
 * PENDIENTE BACKEND:
 * (El "Precio base" usa min_base_price/max_base_price, que filtran initial_base_value:
 *  el precio de la tarjeta. min_price/max_price filtran el precio comercial.)
 * - "Servicio": tbl_vehicle_model_detail.vehicle_service_type existe, pero ni
 *   /vehicles/online lo filtra ni /vehicles/filter-options lo devuelve.
 * - Conteos por opción: el backend no los devuelve (solo el total del listado).
 */
export interface SubastasFilters {
  /** Texto libre: marca, línea, año o placa. */
  q?: string;
  /** vehicle_class (parámetro `model` del backend). */
  type?: string;
  brand?: string;
  yearFrom?: number;
  yearTo?: number;
  kmMin?: number;
  kmMax?: number;
  /** Precio base (COP), inclusive. */
  priceMin?: number;
  priceMax?: number;
  body?: string;
  city?: string;
  transmission?: string;
  fuel?: string;
  traction?: string;
  plate?: number;
}

export type FilterKey = keyof SubastasFilters;

/** Nombre de cada filtro en la URL (?q=mazda&type=Camioneta&plate=3). */
const URL_KEYS: Record<FilterKey, string> = {
  q: "q",
  type: "type",
  brand: "brand",
  yearFrom: "year_from",
  yearTo: "year_to",
  kmMin: "km_min",
  kmMax: "km_max",
  priceMin: "price_min",
  priceMax: "price_max",
  body: "body",
  city: "city",
  transmission: "transmission",
  fuel: "fuel",
  traction: "traction",
  plate: "plate",
};

const NUMERIC = new Set<FilterKey>(["yearFrom", "yearTo", "kmMin", "kmMax", "priceMin", "priceMax", "plate"]);

export const filtersFromSearch = (search: string): SubastasFilters => {
  const params = new URLSearchParams(search);
  const out: SubastasFilters = {};
  for (const [key, name] of Object.entries(URL_KEYS) as [FilterKey, string][]) {
    const raw = params.get(name)?.trim();
    if (!raw) continue;
    if (NUMERIC.has(key)) {
      const n = Number(raw);
      if (Number.isInteger(n) && n >= 0) (out as Record<string, number>)[key] = n;
    } else {
      (out as Record<string, string>)[key] = raw;
    }
  }
  if (out.plate !== undefined && out.plate > 9) delete out.plate;
  return out;
};

/** Query de la URL con los filtros; conserva parámetros ajenos (utm, etc.). */
export const searchFromFilters = (filters: SubastasFilters, current: string) => {
  const params = new URLSearchParams(current);
  for (const [key, name] of Object.entries(URL_KEYS) as [FilterKey, string][]) {
    const value = filters[key];
    if (value === undefined || value === "") params.delete(name);
    else params.set(name, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
};

export const toQuery = (f: SubastasFilters): OnlineVehiclesQuery => ({
  search: f.q?.trim() || undefined,
  model: f.type,
  brand: f.brand,
  min_year: f.yearFrom,
  max_year: f.yearTo,
  min_mileage: f.kmMin,
  max_mileage: f.kmMax,
  min_base_price: f.priceMin,
  max_base_price: f.priceMax,
  body_type: f.body,
  city: f.city,
  transmission_type: f.transmission,
  fuel_type: f.fuel,
  traction_type: f.traction,
  plate_digit: f.plate,
});

/** Rangos de kilometraje sugeridos (se pueden ajustar con Mínimo / Máximo). */
export const PRICE_PRESETS: { label: string; min?: number; max?: number }[] = [
  { label: "Hasta $20 millones", max: 20_000_000 },
  { label: "$20 a $50 millones", min: 20_000_000, max: 50_000_000 },
  { label: "$50 a $100 millones", min: 50_000_000, max: 100_000_000 },
  { label: "Más de $100 millones", min: 100_000_000 },
];

const priceLabel = (min?: number, max?: number) => {
  const preset = PRICE_PRESETS.find(p => p.min === min && p.max === max);
  if (preset) return preset.label;
  if (min !== undefined && max !== undefined) return `${formatPrice(min)} a ${formatPrice(max)}`;
  if (min !== undefined) return `Desde ${formatPrice(min)}`;
  return `Hasta ${formatPrice(max ?? 0)}`;
};

export const KM_PRESETS: { label: string; min?: number; max?: number }[] = [
  { label: "Hasta 50.000 km", max: 50_000 },
  { label: "50.000 a 100.000 km", min: 50_000, max: 100_000 },
  { label: "Más de 100.000 km", min: 100_000 },
];

const kmLabel = (min?: number, max?: number) => {
  const preset = KM_PRESETS.find(p => p.min === min && p.max === max);
  if (preset) return preset.label;
  if (min !== undefined && max !== undefined) return `${formatCount(min)} a ${formatCount(max)} km`;
  if (min !== undefined) return `Desde ${formatCount(min)} km`;
  return `Hasta ${formatCount(max ?? 0)} km`;
};

const yearLabel = (from?: number, to?: number) => {
  if (from !== undefined && from === to) return `Modelo ${from}`;
  if (from !== undefined && to !== undefined) return `Modelo ${from}–${to}`;
  if (from !== undefined) return `Modelo desde ${from}`;
  return `Modelo hasta ${to}`;
};

/** Un filtro aplicado: chip de "Filtrando por" y renglón del mensaje de WhatsApp. */
export interface AppliedFilter {
  id: string;
  label: string;
  /** Campos que se limpian al quitar el chip. */
  keys: FilterKey[];
}

export const appliedFilters = (f: SubastasFilters, typeLabel: (v: string) => string): AppliedFilter[] => {
  const out: AppliedFilter[] = [];
  if (f.q?.trim()) out.push({ id: "q", label: `“${f.q.trim()}”`, keys: ["q"] });
  if (f.type) out.push({ id: "type", label: typeLabel(f.type), keys: ["type"] });
  if (f.yearFrom !== undefined || f.yearTo !== undefined)
    out.push({ id: "year", label: yearLabel(f.yearFrom, f.yearTo), keys: ["yearFrom", "yearTo"] });
  if (f.kmMin !== undefined || f.kmMax !== undefined)
    out.push({ id: "km", label: kmLabel(f.kmMin, f.kmMax), keys: ["kmMin", "kmMax"] });
  if (f.priceMin !== undefined || f.priceMax !== undefined)
    out.push({ id: "price", label: priceLabel(f.priceMin, f.priceMax), keys: ["priceMin", "priceMax"] });
  if (f.brand) out.push({ id: "brand", label: f.brand, keys: ["brand"] });
  if (f.body) out.push({ id: "body", label: f.body, keys: ["body"] });
  if (f.city) out.push({ id: "city", label: `Matrícula ${f.city}`, keys: ["city"] });
  if (f.transmission) out.push({ id: "transmission", label: f.transmission, keys: ["transmission"] });
  if (f.fuel) out.push({ id: "fuel", label: f.fuel, keys: ["fuel"] });
  if (f.traction) out.push({ id: "traction", label: `Tracción ${f.traction}`, keys: ["traction"] });
  if (f.plate !== undefined) out.push({ id: "plate", label: `Placa terminada en ${f.plate}`, keys: ["plate"] });
  return out;
};

export const withoutKeys = (f: SubastasFilters, keys: FilterKey[]): SubastasFilters => {
  const next = { ...f };
  for (const k of keys) delete next[k];
  return next;
};

/** Mensaje para "Crear alerta por WhatsApp" con los filtros activos. */
export const alertMessage = (applied: AppliedFilter[]) =>
  applied.length
    ? `Hola, quiero crear una alerta por WhatsApp. Avísenme cuando entre a subasta un vehículo con estos filtros: ${applied
        .map(a => a.label)
        .join(", ")}.`
    : "Hola, quiero crear una alerta por WhatsApp para que me avisen cuando entren nuevos vehículos a subasta.";
