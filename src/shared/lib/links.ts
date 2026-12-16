import { MAIN_APP_URL, WHATSAPP_NUMBER } from "@/shared/config/env";

import { toPublicId } from "./publicId";
import { detailUrl } from "./router";

/**
 * Rutas del front principal (Melollevo_Front): login, registro y cuenta viven
 * allá. El detalle de vehículos y lotes es una vista de esta landing
 * (/home/vehicles/<código>, /home/lots/<código>).
 */
export const mainAppUrl = (path: string) => `${MAIN_APP_URL}${path}`;

export const routes = {
  login: mainAppUrl("/login"),
  register: mainAppUrl("/register"),
  help: mainAppUrl("/help"),
  myAccount: mainAppUrl("/users/vehicles-progress/me"),
  /** Detalle en la landing; navegar con linkHandler (sin recargar). */
  vehicleDetail: (vehicleId: number) => detailUrl("vehicle", toPublicId(vehicleId)),
  lotDetail: (lotId: number) => detailUrl("lot", toPublicId(lotId)),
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

/** Mensaje de WhatsApp para quien quiere vender o consignar (Header "Vender", footer). */
export const sellUrl = () => whatsappUrl("Hola, quiero vender o consignar vehículos en Me lo llevo.");

/**
 * Redes del footer (368:37898). Solo se muestran las que tienen URL.
 * PENDIENTE NEGOCIO: faltan las cuentas de Facebook, TikTok y LinkedIn.
 */
export const SOCIAL_LINKS: Record<"instagram" | "facebook" | "tiktok" | "linkedin", string | null> = {
  instagram: "https://www.instagram.com/melollevo.col",
  facebook: null,
  tiktok: null,
  linkedin: null,
};
