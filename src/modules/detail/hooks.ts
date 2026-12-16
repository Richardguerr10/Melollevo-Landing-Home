import { useCallback, useEffect, useRef, useState } from "react";

import { onLikeResult, setLiked, useFavorites } from "@/modules/favorites";
import { fromPublicId } from "@/shared/lib/publicId";
import { LandingApiError, LandingService } from "@/shared/api/landing.service";
import type { LandingTarget } from "@/shared/api/types/landing";

export type DetailState<T> =
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "notfound" }
  | { status: "error"; message: string };

/**
 * Carga el detalle del código de la ruta. Un código que no es Sqids canónico (ni
 * un id numérico) es "no encontrado" sin ir al servidor. `retry` vuelve a pedirlo
 * sin caché.
 */
/** Los ids de vehículos y lotes son `integer` de Postgres: un código que decodifica a más es "no encontrado". */
const MAX_ID = 2_147_483_647;

export const useDetail = <T,>(code: string, load: (code: string, options: { fresh?: boolean }) => Promise<T>) => {
  const decoded = fromPublicId(code);
  const id = decoded && decoded <= MAX_ID ? decoded : null;
  const [attempt, setAttempt] = useState(0);
  const key = `${code}#${attempt}`;
  const [result, setResult] = useState<{ key: string; state: DetailState<T> } | null>(null);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    load(code, { fresh: attempt > 0 }).then(
      data => alive && setResult({ key, state: { status: "ready", data } }),
      (error: unknown) => {
        if (!alive) return;
        const notFound = error instanceof LandingApiError && (error.status === 404 || error.code === "not_found");
        setResult({
          key,
          state: notFound
            ? { status: "notfound" }
            : {
                status: "error",
                message: error instanceof Error ? error.message : "No pudimos cargar la información.",
              },
        });
      },
    );
    return () => {
      alive = false;
    };
  }, [id, code, attempt, key, load]);

  const state: DetailState<T> = !id
    ? { status: "notfound" }
    : result?.key === key
      ? result.state
      : { status: "loading" };
  const retry = useCallback(() => setAttempt(a => a + 1), []);
  return { id: id ?? 0, state, retry };
};

/** Detalles montados ahora mismo: el doble montaje de StrictMode no cuenta dos vistas. */
const trackedViews = new Set<string>();

/**
 * Registra una vista cada vez que se monta el detalle (también al volver con
 * atrás/adelante); los errores se ignoran. La clave se libera tras el desmontaje,
 * en una tarea aparte, para que el remontaje inmediato de StrictMode no la repita.
 */
export const useTrackView = (target: LandingTarget, code: string) => {
  useEffect(() => {
    const key = `${target}:${code}`;
    if (trackedViews.has(key)) return;
    trackedViews.add(key);
    LandingService.trackView(target, code).catch(() => undefined);
    return () => {
      setTimeout(() => trackedViews.delete(key), 0);
    };
  }, [target, code]);
};

/**
 * "Seguir" (♡): actualización optimista con POST /landing/likes (servicio Go), que es
 * también el favorito: el corazón de las tarjetas y "Mis favoritos" quedan igual.
 */
export const useFollow = (
  target: LandingTarget,
  code: string,
  numericId: number,
  initial: { liked: boolean; likes: number },
) => {
  const [state, setState] = useState(initial);
  const favoriteId = `${target === "lot" ? "l" : "v"}${numericId}`;

  // El resultado final de la cola (servidor) corrige el contador y la marca.
  useEffect(
    () =>
      onLikeResult(favoriteId, result => {
        if (result) setState({ liked: result.liked, likes: result.likes });
      }),
    [favoriteId],
  );
  // El corazón de las tarjetas (u otro botón de esta página) también mueve este estado.
  const { isFavorite } = useFavorites();
  const liked = isFavorite(favoriteId);
  const [seen, setSeen] = useState(liked);
  if (seen !== liked) {
    setSeen(liked);
    if (liked !== state.liked) setState(s => ({ liked, likes: Math.max(0, s.likes + (liked ? 1 : -1)) }));
  }

  const toggle = useCallback(() => {
    const next = !state.liked;
    setState(s => ({ liked: next, likes: Math.max(0, s.likes + (next ? 1 : -1)) }));
    setSeen(next);
    if (numericId > 0) setLiked(favoriteId, next);
    else LandingService.like(target, code, next).then(r => setState({ liked: r.liked, likes: r.likes }), () => undefined);
  }, [state.liked, numericId, favoriteId, target, code]);

  return { ...state, toggle };
};

/** Compartir: Web Share API si existe; si no, copia el enlace y avisa "Enlace copiado". */
export const useShare = (title: string) => {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const share = useCallback(async () => {
    const url = window.location.href;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        // El usuario cerró el diálogo: no se copia nada.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Copia el enlace:", url);
      return;
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2200);
  }, [title]);

  return { share, copied };
};
