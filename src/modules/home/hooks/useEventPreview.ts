import { useEffect, useState } from "react";

import { type Partner, partnerFromCompany } from "@/shared/lib/partners";
import { AuctionsService } from "@/shared/api/auctions.service";
import { BatchAuctionsService } from "../api/batchAuctions.service";

import type { LandingEvent } from "../model";

export interface EventPreview {
  /** Primeras fotos para el collage (una por vehículo/lote). */
  images: string[];
  /** Precio base más bajo del evento ("Precios desde"). */
  minPrice: number | null;
  /** El backend negó el acceso (evento privado sin sesión o sin invitación). */
  restricted: boolean;
  /** "En alianza con": la empresa con más vehículos en el evento (de la BD). */
  partner: Partner | null;
  /** Cuántos vehículos/lotes del evento aparecen en las fotos (para el "+N"). */
  coveredItems: number;
}

const RESTRICTED: EventPreview = { images: [], minPrice: null, restricted: true, partner: null, coveredItems: 0 };
const LOTS_PREVIEW_LIMIT = 100;
/** Fotos que usan el collage (1 grande + 4) y la franja (4). */
const COLLAGE_SIZE = 5;

/** Una promesa por evento: la franja y la sección de eventos comparten el resultado. */
const cache = new Map<string, Promise<EventPreview>>();

// --- Subastas de vehículos: se agrupan en una sola llamada --------------------
// Todas las tarjetas que se montan en el mismo render piden su resumen; en vez
// de una petición por tarjeta se juntan y se resuelven con /auctions/active/previews.
let queued = new Map<number, (preview: EventPreview) => void>();
let flushScheduled = false;

const flushVehiclePreviews = async () => {
  const batch = queued;
  queued = new Map();
  flushScheduled = false;
  try {
    const previews = new Map((await AuctionsService.previews([...batch.keys()])).map(p => [p.auction_id, p]));
    batch.forEach((resolve, id) => {
      const p = previews.get(id);
      resolve(
        !p || p.restricted
          ? RESTRICTED
          : {
              images: p.images,
              minPrice: p.min_initial_value && p.min_initial_value > 0 ? p.min_initial_value : null,
              restricted: false,
              partner: p.companies?.[0] ? partnerFromCompany(p.companies[0]) : null,
              coveredItems: p.images.length, // una foto por vehículo
            },
      );
    });
  } catch {
    batch.forEach(resolve => resolve(RESTRICTED));
  }
};

const loadVehiclesPreview = (auctionId: number) =>
  new Promise<EventPreview>(resolve => {
    queued.set(auctionId, resolve);
    if (!flushScheduled) {
      flushScheduled = true;
      setTimeout(() => void flushVehiclePreviews(), 0);
    }
  });

// --- Subastas por lotes: su endpoint público ya trae precio y fotos por lote ---
const loadLotsPreview = async (batchAuctionId: number): Promise<EventPreview> => {
  try {
    const { lots } = await BatchAuctionsService.listAuctionLots(batchAuctionId, 0, LOTS_PREVIEW_LIMIT);
    const prices = lots.map(l => l.base_price).filter((v): v is number => typeof v === "number" && v > 0);
    // Fotos repartidas entre lotes: primero la 1.ª de cada lote, luego la 2.ª…
    // Con un solo lote se llenan los cuadros con las fotos de sus vehículos.
    const perLot = lots.map(l => l.images ?? []);
    const images: string[] = [];
    for (let round = 0; images.length < COLLAGE_SIZE && perLot.some(imgs => imgs.length > round); round++) {
      for (const imgs of perLot) {
        if (imgs[round] && images.length < COLLAGE_SIZE) images.push(imgs[round]);
      }
    }
    return {
      images,
      coveredItems: perLot.filter(imgs => imgs.length > 0).slice(0, COLLAGE_SIZE).length,
      minPrice: prices.length ? Math.min(...prices) : null,
      restricted: false,
      // Los lotes no traen la empresa: se usa la que se deduzca del nombre del evento.
      partner: null,
    };
  } catch {
    return RESTRICTED;
  }
};

const loadPreview = (event: LandingEvent) =>
  event.kind === "lots" ? loadLotsPreview(event.id) : loadVehiclesPreview(event.id);

/** Fotos y precio mínimo de un evento; se cachea para la franja y la sección de eventos. */
export const useEventPreview = (event: LandingEvent | undefined) => {
  const [state, setState] = useState<{ key: string; preview: EventPreview } | null>(null);
  const key = event?.key;

  useEffect(() => {
    if (!event) return;
    let alive = true;
    if (!cache.has(event.key)) cache.set(event.key, loadPreview(event));
    void cache.get(event.key)!.then(preview => alive && setState({ key: event.key, preview }));
    return () => {
      alive = false;
    };
    // El evento se identifica por su clave; los cambios de fecha no recargan fotos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return state && state.key === key ? state.preview : null;
};

/**
 * Resúmenes de varios eventos a la vez (para ordenar "Todas nuestras subastas" por
 * precio base). Comparte la caché con useEventPreview: no repite peticiones.
 */
export const useEventPreviews = (events: LandingEvent[]) => {
  const [previews, setPreviews] = useState<ReadonlyMap<string, EventPreview>>(new Map());
  const keys = events.map(e => e.key).join("|");

  useEffect(() => {
    let alive = true;
    for (const event of events) {
      if (!cache.has(event.key)) cache.set(event.key, loadPreview(event));
      void cache.get(event.key)!.then(
        preview => alive && setPreviews(prev => (prev.get(event.key) === preview ? prev : new Map(prev).set(event.key, preview))),
      );
    }
    return () => {
      alive = false;
    };
    // La lista se identifica por sus claves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys]);

  return previews;
};
