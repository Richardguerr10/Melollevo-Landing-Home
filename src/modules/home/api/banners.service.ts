import { cachedGet, createApi } from "@/shared/lib/http";
import type { Banner } from "@/shared/api/types/api";

/** Mismo endpoint que BannerService.getAllBanners del front principal. */
const api = createApi("/banners");

export const BannersService = {
  async list(): Promise<Banner[]> {
    const data = await cachedGet<Banner[]>(api, "/", { skip: 0, limit: 100 }, { ttlMs: 60_000 });
    return Array.isArray(data) ? data : [];
  },
};
