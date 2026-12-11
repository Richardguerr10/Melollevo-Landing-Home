import { MAIN_APP_URL, WHATSAPP_NUMBER } from "@/config/env";

import { toPublicId } from "./publicId";

/**
 * Rutas del front principal (Melollevo_Front). La landing solo muestra el
 * catálogo; el login, el registro y el detalle con la puja viven allá.
 */
export const mainAppUrl = (path: string) => `${MAIN_APP_URL}${path}`;

export const routes = {
  login: mainAppUrl("/login"),
  register: mainAppUrl("/register"),
  help: mainAppUrl("/help"),
  myAccount: mainAppUrl("/users/vehicles-progress/me"),
  vehicleDetail: (vehicleId: number) => mainAppUrl(`/users/auctions/vehicle/details/${toPublicId(vehicleId)}`),
  lotDetail: (lotId: number) => mainAppUrl(`/users/auctions/lot/details/${toPublicId(lotId)}`),
};

/**
 * El front principal guarda en localStorage.redirectPath a dónde volver tras el
 * login (las rutas de detalle son protegidas). Solo sirve si la landing comparte
 * dominio con el front principal; si no, el front lo ignora sin romper nada.
 */
export const rememberRedirect = (path: string) => {
  try {
    const relative = MAIN_APP_URL && path.startsWith(MAIN_APP_URL) ? path.slice(MAIN_APP_URL.length) : path;
    localStorage.setItem("redirectPath", relative);
  } catch {
    /* modo privado: no pasa nada */
  }
};

export const whatsappUrl = (message?: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
