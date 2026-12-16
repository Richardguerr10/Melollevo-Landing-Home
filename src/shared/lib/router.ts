import { useSyncExternalStore } from "react";

/**
 * Enrutador mínimo de la landing: vistas bajo la misma base (VITE_PUBLIC_URL, por
 * defecto /home/): el home ("/"), el listado de subastas ("/auctions"),
 * Contáctanos ("/contact"), Preguntas frecuentes ("/faq") y el detalle de un
 * vehículo ("/vehicles/<código>") o de un lote ("/lots/<código>"), con el código
 * Sqids de src/shared/lib/publicId.ts.
 * El nginx de la imagen ya responde index.html en /home/* (try_files), así que los
 * enlaces directos funcionan. En S3 + CloudFront ver "Despliegue en S3 + CloudFront"
 * del README (dist/404.html o infra/cloudfront-spa-rewrite.js).
 */
const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/** Vistas con un código en la ruta. */
export type DetailPage = "vehicle" | "lot";

export type Page = "home" | "auctions" | "contact" | "faq" | DetailPage;

const DETAIL_PATHS: Record<DetailPage, string> = { vehicle: "/vehicles", lot: "/lots" };

/** "/vehicles/AbC123xy" → { page: "vehicle", code: "AbC123xy" }. */
const matchDetail = (path: string): { page: DetailPage; code: string } | null => {
  for (const page of Object.keys(DETAIL_PATHS) as DetailPage[]) {
    const prefix = `${DETAIL_PATHS[page]}/`;
    if (!path.startsWith(prefix)) continue;
    const code = path.slice(prefix.length);
    if (/^[A-Za-z0-9]+$/.test(code)) return { page, code };
  }
  return null;
};

/** URL del detalle de un vehículo o lote ("/home/vehicles/AbC123xy"). */
export const detailUrl = (page: DetailPage, code: string, hash?: string) =>
  `${BASE}${DETAIL_PATHS[page]}/${encodeURIComponent(code)}${hash ? `#${hash}` : ""}`;

type StaticPage = Exclude<Page, DetailPage>;

const PATHS: Record<StaticPage, string> = { home: "/", auctions: "/auctions", contact: "/contact", faq: "/faq" };

/** URL de una vista, con query opcional ("/home/auctions?q=mazda"). */
export const pageUrl = (page: StaticPage, params?: Record<string, string | undefined>, hash?: string) => {
  const qs = new URLSearchParams(
    Object.entries(params ?? {}).filter((e): e is [string, string] => !!e[1]),
  ).toString();
  return `${BASE}${PATHS[page]}${qs ? `?${qs}` : ""}${hash ? `#${hash}` : ""}`;
};

const currentPath = () => window.location.pathname.slice(BASE.length).replace(/\/$/, "") || "/";

const currentPage = (): Page => {
  const path = currentPath();
  const detail = matchDetail(path);
  if (detail) return detail.page;
  // Cualquier ruta desconocida cae en el home.
  return (Object.keys(PATHS) as StaticPage[]).find(page => PATHS[page] === path) ?? "home";
};

/** Código de la ruta de detalle actual ("/vehicles/<código>"); "" fuera del detalle. */
const currentCode = () => matchDetail(currentPath())?.code ?? "";

const listeners = new Set<() => void>();
/** Avisa en cada cambio de URL: navigate() dentro de la app y atrás/adelante del navegador. */
export const subscribe = (fn: () => void) => {
  listeners.add(fn);
  window.addEventListener("popstate", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("popstate", fn);
  };
};

export const usePage = () => useSyncExternalStore(subscribe, currentPage);

/** Código Sqids de la ruta de detalle; cambia al navegar entre detalles. */
export const useRouteCode = () => useSyncExternalStore(subscribe, currentCode);

/** Cambia de vista sin recargar. Con hash, baja a esa sección al montar. */
export const navigate = (url: string) => {
  window.history.pushState(null, "", url);
  listeners.forEach(fn => fn());
  const hash = new URL(url, window.location.href).hash.slice(1);
  requestAnimationFrame(() => {
    const target = hash ? document.getElementById(hash) : null;
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    else window.scrollTo({ top: 0 });
  });
};

/**
 * onClick para <a href={pageUrl(...)}>: navega dentro de la app y deja pasar
 * Ctrl/Cmd+clic (nueva pestaña).
 */
export const linkHandler = (url: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  navigate(url);
};

export const queryParam = (name: string) => new URLSearchParams(window.location.search).get(name) ?? undefined;
