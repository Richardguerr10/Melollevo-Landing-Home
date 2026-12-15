import { useCallback, useEffect, useSyncExternalStore } from "react";

import { useSession } from "@/context/SessionContext";
import { fromPublicId as fromCode, toPublicId } from "@/lib/publicId";
import { LandingService } from "@/services/landing.service";
import type { FavoriteLot, LandingTarget } from "@/types/landing";

/**
 * Favoritos (corazón de las tarjetas y "Seguir" del detalle), de vehículos y lotes.
 * Los maneja el servicio Go (/api/landing/favorites y /api/landing/likes):
 * - con sesión, quedan en la cuenta y se ven en cualquier dispositivo;
 * - sin sesión, quedan asociados a este navegador (cookie mll_vid) y, al iniciar
 *   sesión, el servicio los pasa a la cuenta.
 *
 * Ids: "v{vehicleId}" para vehículos y "l{lotId}" para lotes, del más reciente al
 * más antiguo.
 */

/** Favoritos que guardaba la versión anterior solo en el navegador: se suben una vez. */
const LEGACY_KEY = "mll_landing_favorites";

const listeners = new Set<() => void>();
let ids: string[] = [];
let lots: FavoriteLot[] = [];
let loaded = false;
let snapshot = JSON.stringify({ ids, lots, loaded });

const emit = () => {
  snapshot = JSON.stringify({ ids, lots, loaded });
  listeners.forEach(l => l());
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

const targetOf = (id: string): LandingTarget => (id.startsWith("l") ? "lot" : "vehicle");
const numericOf = (id: string) => Number(id.slice(1));
const idOf = (target: LandingTarget, numeric: number) => `${target === "lot" ? "l" : "v"}${numeric}`;

const uploadLegacy = async () => {
  let legacy: string[] = [];
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(LEGACY_KEY) ?? "[]");
    legacy = Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return;
  }
  if (legacy.length === 0) return;
  await Promise.all(
    legacy.map(id => LandingService.like(targetOf(id), toPublicId(numericOf(id)), true).catch(() => undefined)),
  );
  try {
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    /* sin almacenamiento */
  }
};

let loadedFor: boolean | null = null;

/** Recarga desde el servicio (al montar y cuando cambia la sesión). */
const load = async (authenticated: boolean, force = false) => {
  if (!force && loadedFor === authenticated) return; // StrictMode / re-render: una vez por estado
  loadedFor = authenticated;
  try {
    await uploadLegacy();
    const res = await LandingService.favorites();
    const fromServer = res.items.flatMap(item => {
      const n = Number(fromCode(item.code));
      return n > 0 ? [idOf(item.target, n)] : [];
    });
    ids = fromServer;
    lots = res.lots;
  } catch {
    loadedFor = null; // se reintenta en el próximo montaje
  }
  loaded = true;
  emit();
};

/** Montar en cada página que muestra favoritos: sigue la sesión. */
export const useFavoritesSync = () => {
  const { isAuthenticated, loading } = useSession();
  useEffect(() => {
    if (!loading) void load(isAuthenticated);
  }, [isAuthenticated, loading]);
};

/**
 * Marca local sin ir al servidor: la usa "Seguir" del detalle, que ya llamó al
 * servicio, para que el corazón de las tarjetas quede igual.
 */
export const setFavoriteLocally = (id: string, liked: boolean) => {
  const has = ids.includes(id);
  if (liked === has) return;
  ids = liked ? [id, ...ids] : ids.filter(x => x !== id);
  if (!liked && id.startsWith("l")) lots = lots.filter(l => Number(fromCode(l.code)) !== numericOf(id));
  emit();
  // Las tarjetas de lotes nuevos las arma el servicio: se recargan.
  if (liked && id.startsWith("l") && loadedFor !== null) void load(loadedFor, true);
};

export const useFavorites = () => {
  const state = JSON.parse(useSyncExternalStore(subscribe, () => snapshot)) as {
    ids: string[];
    lots: FavoriteLot[];
    loaded: boolean;
  };

  const toggle = useCallback((id: string) => {
    const liked = !ids.includes(id);
    setFavoriteLocally(id, liked); // optimista
    LandingService.like(targetOf(id), toPublicId(numericOf(id)), liked).catch(() => setFavoriteLocally(id, !liked));
  }, []);

  return {
    isFavorite: (id: string) => state.ids.includes(id),
    toggle,
    /** IDs de vehículos favoritos, del más reciente al más antiguo. */
    vehicleIds: state.ids.filter(id => id.startsWith("v")).map(numericOf),
    /** Tarjetas de los lotes favoritos que siguen públicos. */
    lots: state.lots,
    lotCount: state.ids.filter(id => id.startsWith("l")).length,
    count: state.ids.length,
    loaded: state.loaded,
  };
};
