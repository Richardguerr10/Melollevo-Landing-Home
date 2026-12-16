import { cachedGet, createApi } from "@/shared/lib/http";
import type { BatchAuctionList, PublicLotsResponse } from "@/shared/api/types/api";

import { MAX_ACTIVE_EVENTS } from "@/shared/api/auctions.service";

/** Mismo módulo que BatchAuctionsServices del front principal: ${VITE_API_URL}/batchauctions */
const api = createApi("/batchauctions");

export const BatchAuctionsService = {
  /** Subastas por lotes activas (listActiveBatchAuctions). */
  listActive(options: { fresh?: boolean } = {}): Promise<BatchAuctionList> {
    return cachedGet<BatchAuctionList>(
      api,
      "/public/active",
      { skip: 0, limit: MAX_ACTIVE_EVENTS, status_filter: "en_linea,programada" },
      options,
    );
  },

  /** Todos los lotes en subasta (getPublicActiveLots). */
  listActiveLots(skip = 0, limit = 12): Promise<PublicLotsResponse> {
    return cachedGet<PublicLotsResponse>(api, "/public/active-lots", {
      skip,
      limit,
      status_filter: "programado,en_subasta",
    });
  },

  /** Lotes de una subasta por lotes (getPublicBatchAuctionLots). */
  listAuctionLots(batchAuctionId: number, skip = 0, limit = 12): Promise<PublicLotsResponse> {
    return cachedGet<PublicLotsResponse>(api, `/public/auction/${batchAuctionId}/lots`, { skip, limit });
  },
};
