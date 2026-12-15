/**
 * Contratos del backend de Python que usa el panel de puja (features/detail/bidding).
 * Tomados de Melollevo/app (routers/auctions_crud.py, batch_auctions_crud.py,
 * auctions_users.py, wining_users.py, realtime.py, schemas/users.py) y de cómo los
 * consume el front principal (Melollevo_Front/src/features/auctions).
 */

export type BidKind = "vehicle" | "lot";

/** Rol del cliente que puja; el resto (staff) no pasa por depósito/firma/términos. */
export const CLIENT_ROLE = "CLIENTE";

/**
 * GET /auth/get-current-user (schemas/users.py · UserData). AuthService lo tipa
 * con lo mínimo; aquí se leen además los campos que exige la puja.
 */
export interface BidderProfile {
  userId: number;
  fullName: string;
  email: string;
  role: string;
  /** has_deposit: depósito de garantía vigente. */
  hasDeposit: boolean;
  /** has_signed_document: contrato de participación firmado. */
  hasSignedDocument: boolean;
  /** accepted_tyc */
  acceptedTerms: boolean;
  /** accepted_data_protection */
  acceptedData: boolean;
  /** needs_update: hay una versión nueva de las condiciones generales. */
  needsUpdate: boolean;
}

/** GET /users/{auction_id}/{user_id}/policy y GET /batchauctions/public/lot-policy/{id}/{user_id} */
export interface PolicyStatusResponse {
  policy: boolean;
}

/** Body de POST .../policy (schemas/auction.py · PolicyAccept). */
export interface PolicyAcceptPayload {
  ip: string;
  os: string;
  browser: string;
  device: "Mobile" | "Tablet" | "Desktop";
}

export interface PolicyAcceptResponse {
  status: string;
  message: string;
}

/** GET /auctionsvehicles/auctions/{auction_id}?include_vehicles=false (campos usados). */
export interface VehicleAuctionDetail {
  auction_id: number;
  status: string;
  auction_policy_id?: string | null;
  has_guarantee?: boolean | null;
  end_date?: string | null;
  end_time?: string | null;
}

/** GET /batchauctions/public/lot/{lot_id} (campos usados). */
export interface PublicLotDetail {
  lot_id: number;
  lot_name: string;
  status_id: number;
  base_price: number;
  current_price: number;
  bids_count: number;
  participant_count: number;
  winning_user_id?: number | null;
  winning_bid_amount?: number | null;
  batch_auction?: {
    batch_auction_id: number;
    auction_name: string;
    status: string;
    start_date: string;
    start_time: string;
    end_date: string;
    end_time: string;
    auction_policy_id?: string | null;
    has_guarantee?: boolean;
  } | null;
}

/** Estados de lote (Melollevo_Front/src/utils/lotStatus.ts ↔ app/constants/lot_constants.py). */
export const LOT_STATUS = {
  SCHEDULED: 2,
  IN_AUCTION: 3,
  FINISHED: 4,
  DISSOLVED: 5,
  ADJUDICATED: 6,
  PENDING_ADJUDICATION: 7,
  PENDING_PAYMENT: 8,
  PAYMENT_VALIDATION: 9,
  PAID: 10,
  PENDING_DELIVERY: 11,
  DELIVERED: 12,
  REJECTED: 13,
} as const;

/** GET /userswining/by-vehicle/{vehicle_id}: solo responde al propio ganador (404 al resto). */
export interface AuctionWinner {
  vehicle_id: number;
  user_id: number;
  highest_bid?: number | null;
}

/** Body de POST /auctionsvehicles/{a}/vehicles/{v}/bids y /batchauctions/{ba}/lots/{l}/bids. */
export interface BidRequest {
  /** Debe ser el usuario de la sesión: el backend responde 403 si no coincide. */
  user_id: number;
  bid_amount: number;
}

export interface BidResponse {
  success: boolean;
  data?: unknown;
}

/** GET /ws/state/vehicle/{vehicle_id} (equivale a `initial_value` del WS). */
export interface VehicleStateMessage {
  type: "initial_value";
  vehicle_id: number;
  auction_id: number;
  current_price: number | string | null;
  vehicle_participant_count?: number;
  vehicle_bid_count?: number;
  auction_participant_count?: number;
  current_leader?: number | null;
  is_user_winning?: boolean;
  winning_bid_amount?: number | null;
  timestamp?: string;
}

/** GET /ws/state/lot/{lot_id} (equivale a `lot_initial_state` del WS). */
export interface LotStateMessage {
  type: "lot_initial_state";
  lot_id: number;
  batch_auction_id: number;
  base_price?: number | null;
  current_price: number | string | null;
  bids_count?: number;
  lot_participant_count?: number;
  batch_participant_count?: number;
  winning_user_id?: number | null;
  winning_bid_amount?: number | null;
  timestamp?: string;
}

/* ---- Publicaciones de Centrifugo (services/auction_service.py, batch_auction_service.py) ---- */

/** Canal vehicle:{id} */
export interface VehicleBidUpdateMessage {
  type: "bid_update";
  vehicle_id: number;
  auction_id: number;
  previous_price: number;
  current_price: number;
  bid_id: number;
  seq?: number;
  winning_user_id: number;
  vehicle_participant_count?: number;
  auction_participant_count?: number;
  timestamp?: string;
}

/** Canal lot:{id} */
export interface LotBidUpdateMessage {
  type: "lot_bid_update";
  lot_id: number;
  batch_auction_id: number;
  previous_price: number;
  current_price: number;
  bid_id: number;
  seq?: number;
  winning_user_id: number;
  lot_participant_count?: number;
  batch_participant_count?: number;
  timestamp?: string;
}

/** Canales auction:{id} (auction_extended) y batch_auction:{id} (batch_auction_extended). */
export interface AuctionExtendedMessage {
  type: "auction_extended" | "batch_auction_extended";
  minutes_added: number;
  /** Fecha naive en hora de Bogotá (YYYY-MM-DDTHH:MM:SS). */
  new_end_time: string;
  reason?: string;
}

export interface AuctionForceFinishMessage {
  type: "auction_force_finish" | "batch_auction_force_finish";
  end_time?: string;
  message?: string;
}

/** auction:{id}: el estado de la subasta cambió (vehicle_status_update / auction_ended). */
export interface VehicleStatusUpdateMessage {
  type: "vehicle_status_update";
  vehicle_id?: number;
  status_auction?: string;
  auction_status?: string | null;
}

export interface AuctionEndedMessage {
  type: "auction_ended";
  statusAuction?: string;
}

/** batch_auction:{id} */
export interface BatchAuctionStatusMessage {
  type: "batch_auction_status_update" | "batch_auction_ended";
  status?: string;
  status_auction_lots?: string;
}

/** lot:{id} */
export interface LotEndedMessage {
  type: "lot_ended_winner" | "lot_dissolved";
  lot_id: number;
  winning_user_id?: number | null;
}

/** Estado vivo normalizado (igual para vehículo y lote). */
export interface LiveBidState {
  currentPrice: number;
  bidCount: number;
  participantCount: number;
  leaderId: number | null;
}

/** Requisitos para pujar, en el orden en que los exige el front principal. */
export type RequirementKey = "deposit" | "signature" | "terms" | "policy";

export interface Requirement {
  key: RequirementKey;
  met: boolean;
}

export type BidOutcome =
  | { ok: true }
  | {
      ok: false;
      message: string;
      /** Rechazo por precio: alguien pujó antes (PRICE_MOVED/INCREMENT_LOW/BELOW_BASE). */
      priceMoved?: boolean;
      /** 403 por condiciones particulares sin aceptar. */
      policyRequired?: boolean;
      /** 401: la sesión venció. */
      sessionExpired?: boolean;
      /** La subasta no está activa o ya finalizó. */
      closed?: boolean;
    };

/** Resultado de la subasta para el usuario (subasta finalizada). */
export type BidResult =
  | "won" // adjudicado
  | "leading" // hizo la oferta más alta; adjudicación pendiente
  | "lost" // pujó y no ganó
  | "dissolved" // lote anulado / sin ofertas
  | "none"; // no participó
