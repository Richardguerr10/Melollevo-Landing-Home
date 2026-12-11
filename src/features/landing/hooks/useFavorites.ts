import { useCallback, useEffect, useSyncExternalStore } from "react";

import { useSession } from "@/context/SessionContext";
import { FavoritesService } from "@/services/favorites.service";

/**
 * Favoritos ("Guarda tus favoritos para no perderlos").
 *
 * - Con sesión, los VEHÍCULOS se guardan en el backend (/favorites,
 *   tbl_user_favorites) y se ven en cualquier dispositivo.
 * - Sin sesión, o para los lotes (el backend solo guarda vehículos), quedan en
 *   este navegador. Al iniciar sesión, los vehículos guardados aquí se suben.
 *
 * Ids: "v{vehicleId}" para vehículos y "l{lotId}" para lotes.
 */
const KEY = "mll_landing_favorites";
const listeners = new Set<() => void>();

const readLocal = (): string[] => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
};

let local = readLocal();
/** Vehículos favoritos del backend; null = sin sesión (modo local). */
let server: Set<string> | null = null;
let snapshot = "";

const isVehicle = (id: string) => id.startsWith("v");
const vehicleIdOf = (id: string) => Number(id.slice(1));

const saveLocal = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(local));
  } catch {
    /* sin almacenamiento: queda solo en memoria */
  }
};

const emit = () => {
  const all = server ? [...server, ...local.filter(id => !isVehicle(id))] : local;
  snapshot = JSON.stringify(all);
  listeners.forEach(l => l());
};
emit();

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

let syncedFor: boolean | null = null;

/** Pasa a favoritos del backend al iniciar sesión (y sube los guardados sin sesión). */
const syncWithSession = async (authenticated: boolean) => {
  if (syncedFor === authenticated) return; // StrictMode / re-render: una sola vez por estado
  syncedFor = authenticated;
  if (!authenticated) {
    server = null;
    emit();
    return;
  }
  try {
    const remote = new Set((await FavoritesService.ids()).map(id => `v${id}`));
    const pending = local.filter(id => isVehicle(id) && !remote.has(id));
    await Promise.all(
      pending.map(id =>
        FavoritesService.add(vehicleIdOf(id)).then(
          () => remote.add(id),
          () => undefined, // p. ej. vehículo de una subasta privada: se descarta
        ),
      ),
    );
    server = remote;
    local = local.filter(id => !isVehicle(id));
    saveLocal();
  } catch {
    server = null; // backend no disponible: se sigue en modo local
    syncedFor = null;
  }
  emit();
};

/** Montar una vez (LandingPage): sigue la sesión para usar los favoritos del backend. */
export const useFavoritesSync = () => {
  const { isAuthenticated, loading } = useSession();
  useEffect(() => {
    if (!loading) void syncWithSession(isAuthenticated);
  }, [isAuthenticated, loading]);
};

/**
 * Del backend vienen del más reciente al más antiguo; los locales se agregan al
 * final al marcarlos, así que se invierten para el mismo orden.
 */
const favoriteVehicleIds = (ids: string[]) =>
  (server ? ids : [...ids].reverse()).filter(isVehicle).map(vehicleIdOf);

export const useFavorites = () => {
  const raw = useSyncExternalStore(subscribe, () => snapshot);
  const ids: string[] = JSON.parse(raw);

  const toggle = useCallback((id: string) => {
    if (server && isVehicle(id)) {
      // Optimista: se pinta ya y se revierte si el backend falla.
      const remote = server;
      const wasFavorite = remote.has(id);
      if (wasFavorite) remote.delete(id);
      else remote.add(id);
      emit();
      const request = wasFavorite ? FavoritesService.remove(vehicleIdOf(id)) : FavoritesService.add(vehicleIdOf(id));
      request.catch(() => {
        if (wasFavorite) remote.add(id);
        else remote.delete(id);
        emit();
      });
      return;
    }
    local = local.includes(id) ? local.filter(x => x !== id) : [...local, id];
    saveLocal();
    emit();
  }, []);

  return {
    isFavorite: (id: string) => ids.includes(id),
    toggle,
    /** IDs de vehículos favoritos, del más reciente al más antiguo. */
    vehicleIds: favoriteVehicleIds(ids),
    count: ids.length,
  };
};
