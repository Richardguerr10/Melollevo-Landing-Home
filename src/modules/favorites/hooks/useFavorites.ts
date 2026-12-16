import { useCallback, useEffect, useSyncExternalStore } from "react";

import { useSession } from "@/shared/session/SessionContext";
import { fromPublicId as fromCode, toPublicId } from "@/shared/lib/publicId";
import { LandingService } from "@/shared/api/landing.service";
import type { FavoriteLot, LandingTarget, LikeResult } from "@/shared/api/types/landing";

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
/** Sube con cada cambio local: una respuesta pedida antes de un cambio no lo pisa. */
let rev = 0;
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
    const started = rev;
    const res = await LandingService.favorites();
    const fromServer = res.items.flatMap(item => {
      const n = Number(fromCode(item.code));
      return n > 0 ? [idOf(item.target, n)] : [];
    });
    // Si el usuario marcó algo mientras llegaba la respuesta, manda lo local.
    if (rev === started) ids = fromServer;
    lots = res.lots.filter(l => ids.includes(`l${fromCode(l.code)}`));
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

const applyLocal = (id: string, liked: boolean) => {
  const has = ids.includes(id);
  if (liked === has) return;
  rev++;
  ids = liked ? [id, ...ids] : ids.filter(x => x !== id);
  if (!liked && id.startsWith("l")) lots = lots.filter(l => `l${fromCode(l.code)}` !== id);
  emit();
};

/** Tarjetas de los lotes seguidos (las arma el servicio): solo actualiza `lots`, nunca las marcas. */
let cardsTimer: ReturnType<typeof setTimeout> | null = null;
const refreshLotCards = () => {
  if (cardsTimer) clearTimeout(cardsTimer);
  cardsTimer = setTimeout(() => {
    LandingService.favorites().then(
      res => {
        lots = res.lots.filter(l => ids.includes(`l${fromCode(l.code)}`));
        emit();
      },
      () => undefined,
    );
  }, 300);
};

/**
 * Cola por vehículo/lote: los clics rápidos (seguir, dejar, seguir) se envían en orden,
 * uno a la vez, y al final queda en el servidor lo último que el usuario eligió. Sin
 * esto, tres POST simultáneos podían guardarse en otro orden y el contador mentía.
 */
type Queue = { desired: boolean; confirmed: boolean | null; running: boolean };
const queues = new Map<string, Queue>();
const resultListeners = new Map<string, Set<(r: LikeResult | null) => void>>();

const notify = (id: string, result: LikeResult | null) => resultListeners.get(id)?.forEach(l => l(result));

/** Se entera del resultado final (null = falló) de cada envío de `id`. */
export const onLikeResult = (id: string, listener: (r: LikeResult | null) => void) => {
  const set = resultListeners.get(id) ?? new Set();
  set.add(listener);
  resultListeners.set(id, set);
  return () => {
    set.delete(listener);
  };
};

const run = async (id: string, q: Queue) => {
  q.running = true;
  let result: LikeResult | null = null;
  try {
    for (;;) {
      const want = q.desired;
      result = await LandingService.like(targetOf(id), toPublicId(numericOf(id)), want);
      q.confirmed = result.liked;
      if (q.desired === want) break; // nadie cambió de opinión mientras tanto
    }
  } catch {
    result = null;
  }
  q.running = false;
  if (result) {
    if (result.liked && id.startsWith("l")) refreshLotCards();
  } else if (q.confirmed !== null) {
    applyLocal(id, q.confirmed); // falló: vuelve a lo último confirmado
  } else {
    applyLocal(id, !q.desired);
  }
  notify(id, result);
};

/** Seguir / dejar de seguir: pinta ya y envía en orden. */
export const setLiked = (id: string, liked: boolean) => {
  applyLocal(id, liked);
  const q = queues.get(id) ?? { desired: liked, confirmed: null, running: false };
  q.desired = liked;
  queues.set(id, q);
  if (!q.running) void run(id, q);
};

export const useFavorites = () => {
  const state = JSON.parse(useSyncExternalStore(subscribe, () => snapshot)) as {
    ids: string[];
    lots: FavoriteLot[];
    loaded: boolean;
  };

  const toggle = useCallback((id: string) => setLiked(id, !ids.includes(id)), []);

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
