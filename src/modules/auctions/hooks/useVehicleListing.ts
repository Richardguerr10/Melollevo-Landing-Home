import { useCallback, useEffect, useRef, useState } from "react";

import { errorDetail, httpStatus } from "@/shared/lib/http";
import { AuctionsService } from "@/shared/api/auctions.service";
import type { FilterOptions, OnlineVehicle } from "@/shared/api/types/api";

import { type SubastasFilters, toQuery } from "../filters";

/** Primera carga: 8 vehículos + la tarjeta de alerta = 3 filas de 3. Cada "Cargar más" trae 3 filas. */
export const LISTING_INITIAL_SIZE = 8;
export const LISTING_LOAD_MORE_SIZE = 9;

/** Vehículos publicados con los filtros del listado, paginados con "Cargar más". */
export const useVehicleListing = (filters: SubastasFilters) => {
  const queryKey = JSON.stringify(toQuery(filters));
  /** Resultado de la última consulta; `key` dice a qué filtros corresponde. */
  const [page, setPage] = useState<{ key: string; vehicles: OnlineVehicle[]; total: number; error: string | null }>({
    key: "",
    vehicles: [],
    total: 0,
    error: null,
  });
  const [loadingMore, setLoadingMore] = useState(false);
  /** Índice desde el que entran las tarjetas nuevas (entrada escalonada). */
  const [appearFrom, setAppearFrom] = useState(0);
  const requestId = useRef(0);

  // Mientras llega la respuesta de los filtros nuevos se muestran esqueletos.
  const loading = page.key !== queryKey;
  const vehicles = loading ? [] : page.vehicles;
  const total = loading ? 0 : page.total;

  useEffect(() => {
    const id = ++requestId.current;
    const query = JSON.parse(queryKey) as ReturnType<typeof toQuery>;
    AuctionsService.listOnlineVehicles({ ...query, skip: 0, limit: LISTING_INITIAL_SIZE })
      .then(res => {
        if (id !== requestId.current) return;
        setAppearFrom(0);
        setPage({ key: queryKey, vehicles: res.vehicles, total: res.total, error: null });
      })
      .catch(err => {
        if (id !== requestId.current) return;
        setPage({
          key: queryKey,
          vehicles: [],
          total: 0,
          error:
            httpStatus(err) === 422
              ? errorDetail(err, "Revisa los valores de los filtros.")
              : "No pudimos cargar los vehículos. Intenta de nuevo en unos segundos.",
        });
      });
  }, [queryKey]);

  const hasMore = vehicles.length < total;

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    const id = requestId.current;
    const query = JSON.parse(queryKey) as ReturnType<typeof toQuery>;
    const skip = vehicles.length;
    setLoadingMore(true);
    try {
      const res = await AuctionsService.listOnlineVehicles({ ...query, skip, limit: LISTING_LOAD_MORE_SIZE });
      if (id !== requestId.current) return;
      setAppearFrom(skip);
      setPage(prev => ({ ...prev, vehicles: [...prev.vehicles, ...res.vehicles], total: res.total }));
    } catch {
      /* se puede reintentar con el mismo botón */
    } finally {
      setLoadingMore(false);
    }
  }, [queryKey, vehicles.length, hasMore, loadingMore]);

  return { vehicles, total, loading, loadingMore, error: loading ? null : page.error, hasMore, loadMore, appearFrom };
};

/**
 * Total de vehículos publicados sin filtros (indicador del banner). Una consulta
 * de un solo vehículo y sin fotos: solo interesa `total`.
 */
export const usePublishedTotal = () => {
  const [total, setTotal] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    AuctionsService.listOnlineVehicles({ limit: 1, include_images: false })
      .then(res => alive && setTotal(res.total))
      .catch(() => alive && setTotal(null));
    return () => {
      alive = false;
    };
  }, []);
  return total;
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

export const vehicleTypeLabel = (value: string) => TYPE_LABELS[value.toLowerCase()] ?? value;

export interface ListingOptions {
  vehicleTypes: string[];
  brands: string[];
  /** Años publicados, del más reciente al más antiguo. */
  years: number[];
  bodyTypes: string[];
  cities: string[];
  transmissions: string[];
  fuels: string[];
  tractions: string[];
}

const EMPTY_OPTIONS: ListingOptions = {
  vehicleTypes: [],
  brands: [],
  years: [],
  bodyTypes: [],
  cities: [],
  transmissions: [],
  fuels: [],
  tractions: [],
};

/** Descarta basura de carga (p. ej. "1" o "-"): un valor de texto tiene letras. */
const words = (list?: string[]) => (list ?? []).filter(v => /[a-záéíóúñ]{2,}/i.test(v));

/** Opciones de cada grupo: DISTINCT en BD de lo publicado (/vehicles/filter-options). */
export const useListingOptions = () => {
  const [options, setOptions] = useState<ListingOptions>(EMPTY_OPTIONS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    AuctionsService.filterOptions()
      .then((res: FilterOptions) => {
        if (!alive) return;
        setOptions({
          vehicleTypes: words(res.vehicle_classes),
          brands: words(res.brands),
          years: (res.models ?? [])
            .map(Number)
            .filter(y => Number.isInteger(y) && y > 1900)
            .sort((a, b) => b - a),
          bodyTypes: words(res.body_types),
          cities: words(res.cities),
          transmissions: words(res.transmission_types),
          fuels: words(res.fuel_types),
          tractions: words(res.traction_types),
        });
      })
      .catch(() => alive && setOptions(EMPTY_OPTIONS))
      .finally(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
  }, []);

  return { options, loaded };
};
