import { cachedGet, createApi } from "@/shared/lib/http";
import type {
  AuctionList,
  AuctionPreview,
  CompanyEntry,
  FilterOptions,
  OnlineVehiclesQuery,
  OnlineVehiclesResponse,
} from "@/shared/api/types/api";

/** Mismo módulo que AuctionsServices del front principal: ${VITE_API_URL}/auctionsvehicles */
const api = createApi("/auctionsvehicles");

/** Máximo que acepta el backend; las subastas activas son pocas. */
export const MAX_ACTIVE_EVENTS = 100;

export const AuctionsService = {
  /** Subastas de vehículos en línea y programadas (AuctionsServices.listActiveAuctions). */
  listActive(options: { fresh?: boolean } = {}): Promise<AuctionList> {
    return cachedGet<AuctionList>(
      api,
      "/auctions/active",
      { skip: 0, limit: MAX_ACTIVE_EVENTS, status_filter: "en_linea,programada", bypass_cache: false },
      options,
    );
  },

  /**
   * Vehículos publicados (AuctionsServices.getOnlineAuctionVehicles). Para una
   * subasta privada responde 401 sin sesión y 403 si el usuario no está invitado.
   */
  listOnlineVehicles(query: OnlineVehiclesQuery): Promise<OnlineVehiclesResponse> {
    return cachedGet<OnlineVehiclesResponse>(api, "/vehicles/online", { skip: 0, limit: 12, ...query });
  },

  /** Marcas y tipos de vehículo publicados (DISTINCT en BD); con auctionId, solo de ese evento. */
  filterOptions(auctionId?: number): Promise<FilterOptions> {
    return cachedGet<FilterOptions>(api, "/vehicles/filter-options", { auction_id: auctionId }, { ttlMs: 60_000 });
  },

  /**
   * Vehículos publicados entre los IDs dados (AuctionsServices.getVehiclesByIds).
   * Los que ya no están en subasta no vienen. Lo usa "Mis favoritos".
   */
  vehiclesByIds(ids: number[]): Promise<OnlineVehiclesResponse> {
    // FastAPI espera ?vehicle_ids=1&vehicle_ids=2 (lista repetida), no el formato de axios.
    const query = [...new Set(ids)]
      .sort((a, b) => a - b)
      .map(id => `vehicle_ids=${id}`)
      .join("&");
    return cachedGet<OnlineVehiclesResponse>(api, `/vehicles/by-ids?${query}`, { limit: 100 });
  },

  /** "En alianza con": empresas dueñas de vehículos publicados (DISTINCT en BD); con auctionId, de ese evento. */
  async companies(auctionId?: number): Promise<CompanyEntry[]> {
    const data = await cachedGet<{ companies: CompanyEntry[] }>(
      api,
      "/vehicles/companies",
      { auction_id: auctionId },
      { ttlMs: 60_000 },
    );
    return data.companies;
  },

  /** Vehículos, precio mínimo y fotos de varias subastas en una sola llamada. */
  async previews(auctionIds: number[]): Promise<AuctionPreview[]> {
    const ids = [...new Set(auctionIds)].sort((a, b) => a - b).join(",");
    const data = await cachedGet<{ previews: AuctionPreview[] }>(api, "/auctions/active/previews", { ids });
    return data.previews;
  },
};
