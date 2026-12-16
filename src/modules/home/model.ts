import { parseDateTime } from "@/shared/lib/dates";
import { findPartner, type Partner } from "@/shared/lib/partners";
import type { Auction, BatchAuction } from "@/shared/api/types/api";

/** Un evento de la landing: subasta de vehículos o subasta por lotes. */
export interface LandingEvent {
  key: string;
  kind: "vehicles" | "lots";
  id: number;
  name: string;
  description: string;
  isLive: boolean;
  startAt: Date | null;
  endAt: Date | null;
  itemsCount: number;
  hasGuarantee: boolean;
  categoryId: number | null;
  categoryName: string | null;
  partner: Partner | null;
  /** Suscripción de tiempo real (mismos canales que el front principal). */
  channel: string;
}

export const eventKey = (kind: LandingEvent["kind"], id: number) => `${kind}:${id}`;

export const fromAuction = (a: Auction): LandingEvent => ({
  key: eventKey("vehicles", a.auction_id),
  kind: "vehicles",
  id: a.auction_id,
  name: a.auction_name,
  description: a.auction_description ?? "",
  isLive: a.status === "en_linea",
  startAt: parseDateTime(a.start_date, a.start_time),
  endAt: parseDateTime(a.end_date, a.end_time),
  itemsCount: a.vehicles_count ?? a.vehicle_ids?.length ?? 0,
  hasGuarantee: !!a.has_guarantee,
  categoryId: a.category_id,
  categoryName: a.category_name,
  partner: findPartner(a.auction_name, a.auction_description),
  channel: `auction:${a.auction_id}`,
});

export const fromBatchAuction = (b: BatchAuction): LandingEvent => ({
  key: eventKey("lots", b.batch_auction_id),
  kind: "lots",
  id: b.batch_auction_id,
  name: b.auction_name,
  description: b.auction_description ?? "",
  isLive: b.status === "en_linea",
  startAt: parseDateTime(b.start_date, b.start_time),
  endAt: parseDateTime(b.end_date, b.end_time),
  itemsCount: b.lots_count ?? b.lot_ids?.length ?? 0,
  hasGuarantee: !!b.has_guarantee,
  categoryId: b.category_id,
  categoryName: b.category_name,
  partner: findPartner(b.auction_name, b.auction_description),
  channel: `batch_auction:${b.batch_auction_id}`,
});

/** En vivo primero (el que cierra antes), luego programados (el que abre antes). */
export const sortEvents = (events: LandingEvent[]) =>
  [...events].sort((a, b) => {
    if (a.isLive !== b.isLive) return a.isLive ? -1 : 1;
    const ta = (a.isLive ? a.endAt : a.startAt)?.getTime() ?? Infinity;
    const tb = (b.isLive ? b.endAt : b.startAt)?.getTime() ?? Infinity;
    return ta - tb;
  });

/** Fecha que cuenta el reloj: apertura si está programado, cierre si está en vivo. */
export const countdownTarget = (e: Pick<LandingEvent, "isLive" | "startAt" | "endAt">) =>
  e.isLive ? e.endAt : e.startAt;

export const itemsLabel = (e: LandingEvent, n = e.itemsCount) =>
  e.kind === "lots" ? (n === 1 ? "lote" : "lotes") : n === 1 ? "vehículo" : "vehículos";

/** Filtros del catálogo; los comparten la franja del evento y la sección de eventos. */
export interface CatalogFilters {
  mode: "vehicles" | "lots";
  eventId?: number;
  brand?: string;
  vehicleType?: string;
  /** "En alianza con": clave de la empresa dueña (/vehicles/companies). Solo vehículos. */
  company?: string;
  /** "Tipo de subasta": category_id del evento (tbl_categories). Solo vehículos. */
  category?: number;
  search?: string;
}
