/**
 * Configuración leída de las variables VITE_*. Mismos nombres que el front
 * principal (VITE_API_URL, VITE_USE_CENTRIFUGO, VITE_CENTRIFUGO_URL) para que la
 * landing se despliegue con el mismo .env.
 */
const trimSlash = (value: string) => value.replace(/\/+$/, "");

export const API_URL = trimSlash(import.meta.env.VITE_API_URL || "/api");

/** Origen del front principal; vacío = mismo dominio que la landing. */
export const MAIN_APP_URL = trimSlash(import.meta.env.VITE_MAIN_APP_URL || "");

export const USE_CENTRIFUGO = import.meta.env.VITE_USE_CENTRIFUGO === "true";

export const CENTRIFUGO_URL =
  import.meta.env.VITE_CENTRIFUGO_URL ||
  `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}/connection/websocket`;

export const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || "573212468325";
