import { useEffect, useMemo, useState } from "react";

import { AuctionsService } from "@/shared/api/auctions.service";
import type { OnlineVehicle } from "@/shared/api/types/api";

/**
 * Datos de los vehículos favoritos que siguen publicados (en subasta o
 * programados), en el orden de favoritos. `unavailable`: cuántos ya no están.
 */
export const useFavoriteVehicles = (vehicleIds: number[]) => {
  const key = vehicleIds.join(",");
  const [state, setState] = useState<{ key: string; vehicles: OnlineVehicle[] } | null>(null);

  useEffect(() => {
    if (!key) return;
    let alive = true;
    const ids = key.split(",").map(Number);
    AuctionsService.vehiclesByIds(ids)
      .then(res => alive && setState({ key, vehicles: res.vehicles }))
      .catch(() => alive && setState({ key, vehicles: [] }));
    return () => {
      alive = false;
    };
  }, [key]);

  return useMemo(() => {
    if (!key) return { vehicles: [], unavailable: 0, loading: false };
    if (!state || state.key !== key) return { vehicles: [], unavailable: 0, loading: true };
    const order = new Map(vehicleIds.map((id, i) => [id, i]));
    const vehicles = [...state.vehicles].sort(
      (a, b) => (order.get(a.vehicleId) ?? 0) - (order.get(b.vehicleId) ?? 0),
    );
    return { vehicles, unavailable: Math.max(vehicleIds.length - vehicles.length, 0), loading: false };
    // vehicleIds está resumido en key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, state]);
};
