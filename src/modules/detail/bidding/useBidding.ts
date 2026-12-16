import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { BiddingService, policyDocumentUrl, toBidNumber } from "./api/bidding.service";
import { realtime, type RealtimeMessage } from "@/shared/api/realtime";
import {
  type BidderProfile,
  type BidKind,
  type BidOutcome,
  type BidResult,
  CLIENT_ROLE,
  type LiveBidState,
  LOT_STATUS,
  type LotStateMessage,
  type Requirement,
  type VehicleStateMessage,
} from "./types";
import type { AuctionInfo, AuctionStatus } from "@/shared/api/types/landing";

import { useNow } from "@/shared/hooks/useNow";

import { parseApiDate } from "./format";

/**
 * Lógica de puja del detalle, replicando el front principal:
 *  - AuctionDetails.tsx / BiddingCard.tsx / BidsAuctions.tsx (vehículos)
 *  - LotAuctionDetails.tsx / LotBiddingCard.tsx / LotBidsAuctions.tsx (lotes)
 * Tiempo real por Centrifugo (shared/api/realtime.ts) con los mismos canales
 * (vehicle:{id} + auction:{id}, lot:{id} + batch_auction:{id}) y, como respaldo,
 * consulta periódica de /ws/state/* (el mismo estado inicial que usa el front).
 */

/** Incremento mínimo del front principal si la subasta no trae `bid_increment`. */
const FALLBACK_INCREMENT: Record<BidKind, number> = {
  vehicle: 200_000, // BidsAuctions.tsx · MIN_INCREMENT
  lot: 1_000_000, // LotBidsAuctions.tsx · MIN_INCREMENT
};

/** Lote ya adjudicado (LOT_STEP_STATUSES de LotAuctionDetails.tsx sin "pendiente de adjudicación"). */
const ADJUDICATED_LOT_STATUSES: number[] = [
  LOT_STATUS.ADJUDICATED,
  LOT_STATUS.PENDING_PAYMENT,
  LOT_STATUS.PAYMENT_VALIDATION,
  LOT_STATUS.PAID,
  LOT_STATUS.PENDING_DELIVERY,
  LOT_STATUS.DELIVERED,
];

const POLL_WITH_SOCKET_MS = 15_000;
const POLL_WITHOUT_SOCKET_MS = 4_000;
const CLOSING_POLL_MS = 8_000;

export type SessionState = "loading" | "anonymous" | "user";

export interface PolicyState {
  /** La subasta tiene condiciones particulares. */
  required: boolean;
  accepted: boolean;
  documentUrl: string | null;
}

export interface ExtensionNotice {
  minutesAdded: number;
  newEnd: Date;
  at: number;
}

export interface UseBiddingArgs {
  kind: BidKind;
  /** vehicle_id o lot_id interno. */
  id: number;
  auction: AuctionInfo;
  basePrice: number;
}

const bidMarkKey = (kind: BidKind, id: number) => `mll_bid_${kind}_${id}`;

const readBidMark = (kind: BidKind, id: number) => {
  try {
    return localStorage.getItem(bidMarkKey(kind, id)) === "1";
  } catch {
    return false;
  }
};

const isStatus = (v: unknown): v is AuctionStatus =>
  v === "en_transicion" || v === "programada" || v === "en_linea" || v === "finalizada";

const normStatus = (v: unknown): AuctionStatus | null => {
  const s = typeof v === "string" ? v.trim() : "";
  return isStatus(s) ? s : null;
};

const fromVehicleState = (m: VehicleStateMessage): LiveBidState => ({
  currentPrice: toBidNumber(m.current_price),
  bidCount: m.vehicle_bid_count ?? 0,
  participantCount: m.vehicle_participant_count ?? 0,
  leaderId: m.current_leader ?? null,
});

const fromLotState = (m: LotStateMessage): LiveBidState => ({
  currentPrice: toBidNumber(m.current_price),
  bidCount: m.bids_count ?? 0,
  participantCount: m.lot_participant_count ?? 0,
  leaderId: m.winning_user_id ?? null,
});

/**
 * Estado leído por HTTP (/ws/state/* tiene caché de ~3 s en el back) o reenviado
 * por el socket: puede llegar más viejo que una puja que ya entró por bid_update.
 * Durante la subasta el precio solo sube, así que nunca se retrocede a uno menor.
 */
const mergeLive = (prev: LiveBidState | null, next: LiveBidState): LiveBidState => {
  if (!prev || next.currentPrice >= prev.currentPrice) return next;
  return {
    ...prev,
    bidCount: Math.max(prev.bidCount, next.bidCount),
    participantCount: Math.max(prev.participantCount, next.participantCount),
  };
};

const num = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
const text = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);

export const useBidding = ({ kind, id, auction, basePrice }: UseBiddingArgs) => {
  const [session, setSession] = useState<SessionState>("loading");
  const [bidder, setBidder] = useState<BidderProfile | null>(null);
  const [policy, setPolicy] = useState<PolicyState>({ required: false, accepted: true, documentUrl: null });
  const [policyLoaded, setPolicyLoaded] = useState(false);
  const [live, setLive] = useState<LiveBidState | null>(null);
  const [status, setStatus] = useState<AuctionStatus>(auction.status);
  const [endsAt, setEndsAt] = useState<Date | null>(() => parseApiDate(auction.end));
  const [extension, setExtension] = useState<ExtensionNotice | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [lotStatusId, setLotStatusId] = useState<number | null>(null);
  const [adjudicatedWinner, setAdjudicatedWinner] = useState<boolean | null>(null);
  const [hasBidHere, setHasBidHere] = useState(() => readBidMark(kind, id));
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);

  const startsAt = useMemo(() => parseApiDate(auction.start), [auction.start]);
  const increment = auction.bid_increment > 0 ? auction.bid_increment : FALLBACK_INCREMENT[kind];
  const userId = bidder?.userId ?? null;

  // El padre puede volver a pedir el detalle: si cambian las props, mandan sobre lo local.
  const [propsSeen, setPropsSeen] = useState({ status: auction.status, end: auction.end });
  if (propsSeen.status !== auction.status || propsSeen.end !== auction.end) {
    setPropsSeen({ status: auction.status, end: auction.end });
    if (propsSeen.status !== auction.status) setStatus(auction.status);
    if (propsSeen.end !== auction.end) setEndsAt(parseApiDate(auction.end));
  }

  /* ---------------- Sesión ---------------- */

  const loadBidder = useCallback(async () => {
    const b = await BiddingService.getBidder();
    setBidder(b);
    setSession(b ? "user" : "anonymous");
    return b;
  }, []);

  useEffect(() => {
    void loadBidder();
    // Vuelve de pagar/firmar/iniciar sesión en el front principal (otra pestaña).
    const onFocus = () => {
      if (document.visibilityState === "visible") void loadBidder();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [loadBidder]);

  /* ---------------- Estado vivo ---------------- */

  const lastSeq = useRef<number | null>(null);
  const seenBids = useRef(new Set<number>());

  const refreshLive = useCallback(async () => {
    try {
      if (kind === "vehicle") {
        const m = await BiddingService.getVehicleState(id);
        if (m) setLive(prev => mergeLive(prev, fromVehicleState(m)));
      } else {
        const m = await BiddingService.getLotState(id);
        if (m) setLive(prev => mergeLive(prev, fromLotState(m)));
      }
      setLastUpdate(Date.now());
    } catch {
      /* el siguiente ciclo (o el socket) lo corrige */
    }
  }, [kind, id]);

  /** Lote: el detalle público trae precio, líder, estado del lote y condiciones particulares. */
  const refreshLot = useCallback(async () => {
    if (kind !== "lot") return null;
    try {
      const lot = await BiddingService.getLot(id);
      setLotStatusId(lot.status_id);
      setLive(prev => ({
        currentPrice: Math.max(lot.current_price || lot.base_price || 0, prev?.currentPrice ?? 0),
        bidCount: Math.max(lot.bids_count || 0, prev?.bidCount ?? 0),
        participantCount: lot.participant_count || prev?.participantCount || 0,
        leaderId: lot.winning_user_id ?? prev?.leaderId ?? null,
      }));
      const s = normStatus(lot.batch_auction?.status);
      if (s) setStatus(s);
      return lot;
    } catch {
      return null;
    }
  }, [kind, id]);

  /* ---------------- Requisitos (condiciones particulares) ---------------- */

  const loadPolicy = useCallback(
    async (uid: number) => {
      let policyId: string | null = null;
      let known = false;
      try {
        if (kind === "vehicle") {
          const a = await BiddingService.getVehicleAuction(auction.id);
          policyId = a.auction_policy_id || null;
          known = true;
        } else {
          const lot = await refreshLot();
          if (lot) {
            policyId = lot.batch_auction?.auction_policy_id || null;
            known = true;
          }
        }
      } catch {
        /* sin permiso de lectura: se infiere de policy_url y el back lo exige igual al pujar */
      }
      const required = known ? !!policyId : !!auction.policy_url;
      const documentUrl = auction.policy_url || (policyId ? policyDocumentUrl(policyId) : null);
      const accepted = required
        ? kind === "vehicle"
          ? await BiddingService.hasAcceptedVehiclePolicy(auction.id, uid)
          : await BiddingService.hasAcceptedLotPolicy(auction.id, uid)
        : true;
      setPolicy({ required, accepted, documentUrl });
      setPolicyLoaded(true);
    },
    [kind, auction.id, auction.policy_url, refreshLot],
  );

  useEffect(() => {
    if (userId == null) return;
    void loadPolicy(userId);
    void refreshLive();
  }, [userId, loadPolicy, refreshLive]);

  // Anónimo en un lote: el detalle público igual da precio y estado.
  useEffect(() => {
    if (session === "anonymous" && kind === "lot") void refreshLot();
  }, [session, kind, refreshLot]);

  const requirements = useMemo<Requirement[]>(() => {
    if (!bidder) return [];
    const isClient = bidder.role === CLIENT_ROLE;
    const list: Requirement[] = [];
    // Orden de BiddingCard.tsx / LotBiddingCard.tsx: depósito (si la subasta pide
    // garantía) → contrato firmado; luego términos (BidsAuctions.tsx al ofertar) y
    // condiciones particulares (AuctionDetails.tsx, exigen el contrato firmado).
    if (isClient && auction.has_guarantee !== false) list.push({ key: "deposit", met: bidder.hasDeposit });
    list.push({ key: "signature", met: bidder.hasSignedDocument });
    if (isClient) {
      list.push({
        key: "terms",
        met: bidder.acceptedTerms && bidder.acceptedData && !bidder.needsUpdate,
      });
    }
    if (policy.required) list.push({ key: "policy", met: policy.accepted });
    return list;
  }, [bidder, auction.has_guarantee, policy.required, policy.accepted]);

  const ready = session === "user" && policyLoaded && requirements.every(r => r.met);

  const acceptPolicy = useCallback(async () => {
    if (!bidder) return false;
    try {
      if (kind === "vehicle") await BiddingService.acceptVehiclePolicy(auction.id, bidder.userId);
      else await BiddingService.acceptLotPolicy(auction.id, bidder.userId);
      setPolicy(p => ({ ...p, accepted: true }));
      return true;
    } catch {
      return false;
    }
  }, [bidder, kind, auction.id]);

  /* ---------------- Tiempo real ---------------- */

  const channels = useMemo(
    () => (kind === "vehicle" ? [`vehicle:${id}`, `auction:${auction.id}`] : [`lot:${id}`, `batch_auction:${auction.id}`]),
    [kind, id, auction.id],
  );

  const socketActive = session === "user" && realtime.enabled && status !== "finalizada";

  const applyBid = useCallback(
    (price: number, leader: number | null, bidId: number | undefined, seq: number | undefined, participants?: number) => {
      if (bidId !== undefined) {
        if (seenBids.current.has(bidId)) return;
        seenBids.current.add(bidId);
      }
      // Hueco en la secuencia del vehículo/lote: se perdió una puja, se recarga.
      if (seq !== undefined) {
        if (lastSeq.current !== null && seq > lastSeq.current + 1) void refreshLive();
        lastSeq.current = Math.max(seq, lastSeq.current ?? 0);
      }
      setLive(prev => {
        const base = prev ?? { currentPrice: 0, bidCount: 0, participantCount: 0, leaderId: null };
        const newer = price >= base.currentPrice;
        return {
          currentPrice: newer ? price : base.currentPrice,
          bidCount: base.bidCount + 1,
          participantCount: participants ?? base.participantCount,
          leaderId: newer ? leader : base.leaderId,
        };
      });
      setLastUpdate(Date.now());
    },
    [refreshLive],
  );

  const applyExtension = useCallback((newEndRaw: unknown, minutes: unknown) => {
    const newEnd = parseApiDate(text(newEndRaw));
    if (!newEnd) return;
    setEndsAt(prev => (prev && prev.getTime() === newEnd.getTime() ? prev : newEnd));
    setExtension({ minutesAdded: num(minutes) ?? 0, newEnd, at: Date.now() });
  }, []);

  const handleMessage = useCallback(
    (channel: string, m: RealtimeMessage) => {
      if (!channels.includes(channel)) return;
      switch (m.type) {
        // ---- vehículo ----
        case "bid_update":
          if (num(m.vehicle_id) !== undefined && m.vehicle_id !== id) return;
          applyBid(
            toBidNumber(m.current_price),
            num(m.winning_user_id) ?? null,
            num(m.bid_id),
            num(m.seq),
            num(m.vehicle_participant_count),
          );
          return;
        case "initial_value":
          if (m.vehicle_id === id) setLive(prev => mergeLive(prev, fromVehicleState(m as unknown as VehicleStateMessage)));
          return;
        case "auction_extended":
        case "batch_auction_extended":
          applyExtension(m.new_end_time, m.minutes_added);
          return;
        case "vehicle_status_update": {
          const s = normStatus(m.auction_status) ?? normStatus(m.status_auction);
          if (s) setStatus(s);
          return;
        }
        case "auction_ended":
          setStatus(normStatus(m.statusAuction) ?? "finalizada");
          return;
        case "auction_force_finish":
        case "batch_auction_force_finish":
          setNotice(text(m.message) ?? "La subasta finalizará a la hora programada sin más extensiones.");
          return;
        // ---- lote ----
        case "lot_bid_update":
          if (m.lot_id !== id) return;
          applyBid(
            toBidNumber(m.current_price),
            num(m.winning_user_id) ?? null,
            num(m.bid_id),
            num(m.seq),
            num(m.lot_participant_count),
          );
          return;
        case "lot_initial_state":
          if (m.lot_id === id) setLive(prev => mergeLive(prev, fromLotState(m as unknown as LotStateMessage)));
          return;
        case "lot_ended_winner":
          if (m.lot_id !== id) return;
          setStatus("finalizada");
          setLotStatusId(LOT_STATUS.PENDING_ADJUDICATION);
          if (num(m.winning_user_id) !== undefined) {
            setLive(prev => (prev ? { ...prev, leaderId: num(m.winning_user_id) ?? null } : prev));
          }
          return;
        case "lot_dissolved":
          if (m.lot_id !== id) return;
          setStatus("finalizada");
          setLotStatusId(LOT_STATUS.DISSOLVED);
          return;
        case "batch_auction_ended":
          setStatus("finalizada");
          return;
        case "batch_auction_status_update": {
          const s = normStatus(m.status) ?? normStatus(m.status_auction_lots);
          if (s) setStatus(s);
          return;
        }
        default:
          return;
      }
    },
    [channels, id, applyBid, applyExtension],
  );

  useEffect(() => {
    if (!socketActive) return;
    const off = realtime.listen(handleMessage);
    // acquire (con conteo) y no sync(): sync() es un único conjunto global y soltaría
    // los canales de otros componentes de la página (p. ej. useActiveEvents).
    const releaseChannels = realtime.acquire(channels);
    return () => {
      off();
      releaseChannels();
    };
  }, [socketActive, channels, handleMessage]);

  /* ---------------- Fases según el reloj ---------------- */

  const nowTick = useNow();

  const opened = !!startsAt && nowTick >= startsAt.getTime();
  const pastEnd = !!endsAt && nowTick >= endsAt.getTime();
  /**
   * Fase efectiva: el backend cambia el estado unos segundos después de la hora
   * (tarea programada). Igual que el front principal, el contador manda: al llegar
   * a 0 se corta la puja aunque el estado todavía no haya cambiado.
   */
  const phase: "scheduled" | "live" | "closing" | "finished" =
    status === "finalizada"
      ? "finished"
      : status === "en_linea" || opened
        ? pastEnd
          ? "closing"
          : "live"
        : "scheduled";

  // Respaldo del socket: consulta periódica del precio mientras se puede pujar.
  useEffect(() => {
    if (session !== "user" || phase !== "live") return;
    const every = realtime.enabled ? POLL_WITH_SOCKET_MS : POLL_WITHOUT_SOCKET_MS;
    const t = setInterval(() => void refreshLive(), every);
    const onOnline = () => void refreshLive();
    window.addEventListener("online", onOnline);
    return () => {
      clearInterval(t);
      window.removeEventListener("online", onOnline);
    };
  }, [session, phase, refreshLive]);

  // Al pasar la hora: se consulta el estado hasta que el backend confirme el cierre
  // (o una extensión que haya llegado sin socket).
  const refreshStatus = useCallback(async () => {
    if (kind === "lot") {
      await refreshLot();
      return;
    }
    try {
      const a = await BiddingService.getVehicleAuction(auction.id);
      const s = normStatus(a.status);
      if (s) setStatus(s);
      if (a.end_date && a.end_time) {
        const d = parseApiDate(`${a.end_date}T${a.end_time}`);
        if (d && (!endsAt || d.getTime() > endsAt.getTime())) setEndsAt(d);
      }
    } catch {
      /* sin permiso: se queda en "cerrando" y el socket lo confirma */
    }
  }, [kind, refreshLot, auction.id, endsAt]);

  useEffect(() => {
    if (session !== "user" || phase !== "closing") return;
    void refreshLive();
    const t = setInterval(() => {
      void refreshStatus();
      void refreshLive();
    }, CLOSING_POLL_MS);
    return () => clearInterval(t);
  }, [session, phase, refreshStatus, refreshLive]);

  /* ---------------- Resultado ---------------- */

  useEffect(() => {
    if (session !== "user" || status !== "finalizada" || userId == null) return;
    let alive = true;
    void refreshLive();
    if (kind === "vehicle") {
      // AuctionDetails.tsx: el adjudicatario sale de /userswining/by-vehicle, no del líder del socket.
      void BiddingService.getVehicleWinner(id).then(w => {
        if (alive) setAdjudicatedWinner(!!w && w.user_id === userId);
      });
    } else {
      void refreshLot().then(lot => {
        if (alive && lot) setAdjudicatedWinner(lot.winning_user_id === userId);
      });
    }
    return () => {
      alive = false;
    };
  }, [session, status, userId, kind, id, refreshLive, refreshLot]);

  const isLeader = userId != null && live?.leaderId === userId;

  const result: BidResult = useMemo(() => {
    if (kind === "lot" && lotStatusId === LOT_STATUS.DISSOLVED) return "dissolved";
    if (kind === "lot") {
      // LotAuctionDetails.tsx: en "pendiente de adjudicación" se trata al mejor postor.
      const adjudicated = lotStatusId !== null && ADJUDICATED_LOT_STATUSES.includes(lotStatusId);
      if (adjudicatedWinner && adjudicated) return "won";
      if (isLeader || adjudicatedWinner) return "leading";
    } else {
      if (adjudicatedWinner) return "won";
      if (isLeader) return "leading";
    }
    return hasBidHere ? "lost" : "none";
  }, [kind, lotStatusId, adjudicatedWinner, isLeader, hasBidHere]);

  /* ---------------- Pujar ---------------- */

  const currentPrice = live?.currentPrice ?? 0;
  // El motor rechaza montos <= precio base y < actual + incremento (hot_state.py).
  const minimumBid = Math.max(currentPrice, basePrice) + increment;

  const placeBid = useCallback(
    async (amount: number): Promise<BidOutcome> => {
      if (!bidder) return { ok: false, sessionExpired: true, message: "Ingresa para pujar." };
      if (amount < minimumBid) {
        return { ok: false, priceMoved: true, message: "Tu oferta es menor a la actual" };
      }
      const body = { user_id: bidder.userId, bid_amount: amount };
      const outcome =
        kind === "vehicle"
          ? await BiddingService.placeVehicleBid(auction.id, id, body)
          : await BiddingService.placeLotBid(auction.id, id, body);

      if (outcome.ok) {
        try {
          localStorage.setItem(bidMarkKey(kind, id), "1");
        } catch {
          /* modo privado */
        }
        setHasBidHere(true);
        // Mientras llega el bid_update: precio y liderazgo propios.
        setLive(prev =>
          prev && amount > prev.currentPrice ? { ...prev, currentPrice: amount, leaderId: bidder.userId } : prev,
        );
        window.setTimeout(() => void refreshLive(), 1200);
      } else if (outcome.priceMoved) {
        void refreshLive();
      } else if (outcome.policyRequired) {
        setPolicy(p => ({ ...p, required: true, accepted: false }));
      } else if (outcome.closed) {
        void refreshStatus();
      } else if (outcome.sessionExpired) {
        void loadBidder();
      }
      return outcome;
    },
    [bidder, minimumBid, kind, auction.id, id, refreshLive, refreshStatus, loadBidder],
  );

  return {
    session,
    bidder,
    requirements,
    requirementsLoaded: policyLoaded,
    ready,
    policy,
    acceptPolicy,
    refreshUser: loadBidder,
    live,
    currentPrice,
    increment,
    minimumBid,
    isLeader,
    hasBidHere,
    status,
    phase,
    startsAt,
    endsAt,
    extension,
    notice,
    dismissNotice: () => setNotice(null),
    result,
    realtimeMode: socketActive ? ("socket" as const) : ("polling" as const),
    lastUpdate,
    placeBid,
  };
};

export type BiddingModel = ReturnType<typeof useBidding>;
