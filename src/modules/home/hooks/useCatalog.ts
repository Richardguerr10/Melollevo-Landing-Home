import { useCallback, useEffect, useRef, useState } from "react";

import { errorDetail, httpStatus } from "@/shared/lib/http";
import { partnerFromCompany } from "@/shared/lib/partners";
import { AuctionsService } from "@/shared/api/auctions.service";
import { BatchAuctionsService } from "../api/batchAuctions.service";
import type { OnlineVehicle, PublicLot } from "@/shared/api/types/api";

import type { CatalogFilters } from "../model";

/** Se muestran 8 (dos filas en escritorio, como el diseño v3.1); cada "Cargar más" trae 8 más. */
export const CATALOG_INITIAL_SIZE = 8;
export const CATALOG_LOAD_MORE_SIZE = 8;

export type CatalogItem = { kind: "vehicle"; data: OnlineVehicle } | { kind: "lot"; data: PublicLot };

interface Page {
  items: CatalogItem[];
  total: number;
}

const fetchPage = async (filters: CatalogFilters, skip: number, limit: number): Promise<Page> => {
  if (filters.mode === "lots") {
    const res = filters.eventId
      ? await BatchAuctionsService.listAuctionLots(filters.eventId, skip, limit)
      : await BatchAuctionsService.listActiveLots(skip, limit);
    return { items: res.lots.map(data => ({ kind: "lot", data })), total: res.total_items };
  }

  // La búsqueda libre la resuelve el backend (marca, línea, año o placa), paginada.
  const res = await AuctionsService.listOnlineVehicles({
    auction_id: filters.eventId,
    brand: filters.brand,
    model: filters.vehicleType,
    company: filters.company,
    category: filters.category,
    search: filters.search?.trim() || undefined,
    skip,
    limit,
  });
  return { items: res.vehicles.map(data => ({ kind: "vehicle", data })), total: res.total };
};

/** Catálogo paginado con "Cargar más", como VehiclesListUsers en el home actual. */
export const useCatalog = (filters: CatalogFilters) => {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Índice donde empieza el último bloque cargado: las tarjetas nuevas entran escalonadas desde ahí. */
  const [appearFrom, setAppearFrom] = useState(0);
  const requestId = useRef(0);

  const filtersKey = JSON.stringify(filters);

  useEffect(() => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    fetchPage(filters, 0, CATALOG_INITIAL_SIZE)
      .then(page => {
        if (id !== requestId.current) return;
        setAppearFrom(0);
        setItems(page.items);
        setTotal(page.total);
      })
      .catch(err => {
        if (id !== requestId.current) return;
        setItems([]);
        setTotal(0);
        const status = httpStatus(err);
        setError(
          status === 401
            ? "Este evento es privado: inicia sesión para ver sus vehículos."
            : status === 403
              ? errorDetail(err, "No tienes acceso a este evento privado.")
              : "No pudimos cargar el catálogo. Intenta de nuevo en unos segundos.",
        );
      })
      .finally(() => id === requestId.current && setLoading(false));
    // filtersKey resume el objeto de filtros.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey]);

  const hasMore = items.length < total;

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    const id = requestId.current;
    setLoadingMore(true);
    try {
      const page = await fetchPage(filters, items.length, CATALOG_LOAD_MORE_SIZE);
      if (id !== requestId.current) return;
      setAppearFrom(items.length);
      setItems(prev => [...prev, ...page.items]);
      setTotal(page.total);
    } catch {
      /* se puede reintentar con el mismo botón */
    } finally {
      setLoadingMore(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey, items.length, hasMore, loadingMore]);

  return { items, total, loading, loadingMore, error, hasMore, loadMore, appearFrom };
};

/** Etiquetas con tilde para los vehicle_class de BD; el valor enviado es el de BD. */
const TYPE_LABELS: Record<string, string> = {
  automovil: "Automóvil",
  camion: "Camión",
  camioneta: "Camioneta",
  sedan: "Sedán",
  bus: "Bus",
  buseta: "Buseta",
  motocicleta: "Motocicleta",
};

export interface Option {
  value: string;
  label: string;
}

/**
 * Marcas y tipos de vehículo publicados (DISTINCT en BD vía /vehicles/filter-options).
 * Con un evento elegido, solo los de ese evento.
 */
export const useFilterOptions = (auctionId?: number) => {
  const [options, setOptions] = useState<{
    key: string;
    brands: Option[];
    vehicleTypes: Option[];
    companies: Option[];
  } | null>(null);
  const key = String(auctionId ?? "all");

  useEffect(() => {
    let alive = true;
    Promise.all([AuctionsService.filterOptions(auctionId), AuctionsService.companies(auctionId).catch(() => [])])
      .then(([res, companies]) => {
        if (!alive) return;
        setOptions({
          key,
          // "En alianza con": DISTINCT de las empresas dueñas de los vehículos publicados.
          companies: companies.map(c => ({ value: c.key, label: partnerFromCompany(c).name })),
          brands: (res.brands ?? []).map(b => ({ value: b, label: b })),
          vehicleTypes: (res.vehicle_classes ?? [])
            // Descarta basura de carga (p. ej. "1"): un tipo tiene letras.
            .filter(t => /[a-záéíóúñ]{2,}/i.test(t))
            .map(t => ({ value: t, label: TYPE_LABELS[t.toLowerCase()] ?? t })),
        });
      })
      .catch(() => alive && setOptions({ key, brands: [], vehicleTypes: [], companies: [] }));
    return () => {
      alive = false;
    };
  }, [auctionId, key]);

  return options && options.key === key ? options : { brands: [], vehicleTypes: [], companies: [] };
};
