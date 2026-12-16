import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from "axios";

import { API_URL } from "@/shared/config/env";

/**
 * Cliente HTTP único de la landing.
 *
 * La sesión vive en cookies (access_token / refresh_token) que pone el backend,
 * igual que en el front principal: todas las peticiones van con credenciales.
 * Ante un 401 se intenta renovar una sola vez con /auth/refresh (compartida
 * entre peticiones simultáneas), como hace utils/sessionGuard.ts del front.
 */
type RetriableConfig = InternalAxiosRequestConfig & { _sessionRetry?: boolean };

const isAuthEndpoint = (url?: string) => !!url && /\/auth\//.test(url);

let refreshing: Promise<boolean> | null = null;

export const refreshSession = (): Promise<boolean> => {
  refreshing ??= fetch(`${API_URL}/auth/refresh`, {
    method: "POST",
    credentials: "include",
    body: new URLSearchParams(),
  })
    .then(r => r.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
};

const withSessionRefresh = (instance: AxiosInstance) => {
  instance.interceptors.response.use(
    response => response,
    async (error: AxiosError) => {
      const config = error.config as RetriableConfig | undefined;
      if (error.response?.status !== 401 || !config || config._sessionRetry || isAuthEndpoint(config.url)) {
        return Promise.reject(error);
      }
      config._sessionRetry = true;
      if (await refreshSession()) return instance(config);
      return Promise.reject(error);
    },
  );
  return instance;
};

/**
 * Instancia para un módulo del backend, p. ej. createApi("/auctionsvehicles").
 * `base` cambia el API (por defecto VITE_API_URL), p. ej. el de la landing en Go.
 */
export const createApi = (prefix = "", base = API_URL): AxiosInstance =>
  withSessionRefresh(
    axios.create({
      baseURL: `${base}${prefix}`,
      withCredentials: true,
      timeout: 20000,
      headers: { Accept: "application/json" },
    }),
  );

export const httpStatus = (error: unknown): number | undefined =>
  axios.isAxiosError(error) ? error.response?.status : undefined;

export const errorDetail = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError(error)) {
    const detail = (error.response?.data as { detail?: unknown } | undefined)?.detail;
    if (typeof detail === "string") return detail;
  }
  return fallback;
};

type QueryParams = Record<string, string | number | boolean | undefined | null>;

interface CachedGet {
  promise: Promise<unknown>;
  /** Mientras la petición está en curso no vence: los que lleguen la comparten. */
  expires: number;
}

const getCache = new Map<string, CachedGet>();

/**
 * GET con deduplicación: dos llamadas iguales comparten la misma petición en
 * curso, y la respuesta se reutiliza durante `ttlMs`. Evita las peticiones
 * repetidas al cargar la landing (doble montaje de StrictMode, la franja y la
 * sección de eventos pidiendo lo mismo, etc.). `fresh` fuerza ir al servidor.
 */
export const cachedGet = <T>(
  api: AxiosInstance,
  url: string,
  params: QueryParams = {},
  { ttlMs = 15_000, fresh = false }: { ttlMs?: number; fresh?: boolean } = {},
): Promise<T> => {
  const clean = Object.entries(params)
    .filter(
      (entry): entry is [string, string | number | boolean] =>
        entry[1] !== undefined && entry[1] !== null && entry[1] !== "",
    )
    .sort(([a], [b]) => a.localeCompare(b));
  const key = `${api.defaults.baseURL ?? ""}${url}?${new URLSearchParams(clean.map(([k, v]) => [k, String(v)]))}`;

  const hit = getCache.get(key);
  if (!fresh && hit && hit.expires > Date.now()) return hit.promise as Promise<T>;

  const entry: CachedGet = {
    promise: api.get<T>(url, { params: Object.fromEntries(clean) }).then(r => r.data),
    expires: Number.POSITIVE_INFINITY,
  };
  getCache.set(key, entry);
  entry.promise.then(
    () => {
      entry.expires = Date.now() + ttlMs;
    },
    () => {
      if (getCache.get(key) === entry) getCache.delete(key);
    },
  );
  return entry.promise as Promise<T>;
};
