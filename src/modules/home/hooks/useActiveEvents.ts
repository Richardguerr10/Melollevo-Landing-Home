import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useSession } from "@/shared/session/SessionContext";
import { AuctionsService } from "@/shared/api/auctions.service";
import { BatchAuctionsService } from "../api/batchAuctions.service";
import { realtime } from "@/shared/api/realtime";

import { fromAuction, fromBatchAuction, type LandingEvent, sortEvents } from "../model";

/**
 * Eventos activos (en línea y programados) de vehículos y de lotes, como los
 * junta CombinedEventsList en el home actual. Con sesión, escucha en tiempo real
 * las extensiones de cierre y recarga cuando un evento finaliza (el backend
 * invalida su caché antes de avisar, igual que en MainAuctionPage).
 */
export const useActiveEvents = () => {
  const { isAuthenticated } = useSession();
  const [events, setEvents] = useState<LandingEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const reloadTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // `fresh`: las recargas (contador en cero, aviso de cierre) no usan la respuesta deduplicada.
  const load = useCallback(async (fresh = false) => {
    const [auctions, batches] = await Promise.allSettled([
      AuctionsService.listActive({ fresh }),
      BatchAuctionsService.listActive({ fresh }),
    ]);
    const next: LandingEvent[] = [];
    if (auctions.status === "fulfilled") next.push(...auctions.value.auctions.map(fromAuction));
    if (batches.status === "fulfilled") next.push(...batches.value.auctions.map(fromBatchAuction));
    setError(auctions.status === "rejected" && batches.status === "rejected");
    setEvents(sortEvents(next));
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Un evento que pasa de programado a en vivo (o que cierra) cambia de estado
  // en el servidor: se vuelve a consultar cuando el reloj llega a cero.
  useEffect(() => {
    const now = Date.now();
    const next = events
      .map(e => (e.isLive ? e.endAt : e.startAt)?.getTime() ?? Infinity)
      .filter(t => t > now)
      .sort((a, b) => a - b)[0];
    if (!Number.isFinite(next)) return;
    const wait = Math.min(next - now + 3000, 2 ** 31 - 1);
    const t = setTimeout(() => void load(true), wait);
    return () => clearTimeout(t);
  }, [events, load]);

  const channels = useMemo(() => events.map(e => e.channel), [events]);

  useEffect(() => {
    if (!isAuthenticated || !realtime.enabled) return;
    realtime.sync(channels);
    return () => realtime.sync([]);
  }, [isAuthenticated, channels]);

  useEffect(() => {
    if (!isAuthenticated || !realtime.enabled) return;
    return realtime.listen((channel, message) => {
      if (message.type === "auction_extended" || message.type === "batch_auction_extended") {
        if (!message.new_end_time) return;
        const endAt = new Date(message.new_end_time);
        if (Number.isNaN(endAt.getTime())) return;
        setEvents(prev => prev.map(e => (e.channel === channel ? { ...e, endAt } : e)));
      }
      if (message.type === "auction_ended" || message.type === "batch_auction_ended") {
        if (reloadTimer.current) clearTimeout(reloadTimer.current);
        reloadTimer.current = setTimeout(() => void load(true), 500);
      }
    });
  }, [isAuthenticated, load]);

  useEffect(
    () => () => {
      if (reloadTimer.current) clearTimeout(reloadTimer.current);
    },
    [],
  );

  return { events, loading, error, reload: load };
};
