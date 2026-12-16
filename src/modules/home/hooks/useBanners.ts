import { useEffect, useState } from "react";

import { BannersService } from "../api/banners.service";
import type { Banner } from "@/shared/api/types/api";

/** Banners administrables (los mismos que muestra BannersCarrousel en el home actual). */
export const useBanners = () => {
  const [banners, setBanners] = useState<Banner[]>([]);
  useEffect(() => {
    BannersService.list()
      .then(list => setBanners(list.filter(b => !!b.image_url)))
      .catch(() => setBanners([]));
  }, []);
  return banners;
};
