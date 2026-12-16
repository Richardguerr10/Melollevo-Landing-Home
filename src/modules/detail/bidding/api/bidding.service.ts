import axios from "axios";

import { API_URL } from "@/shared/config/env";
import { createApi, errorDetail, httpStatus } from "@/shared/lib/http";
import { AuthService } from "@/shared/api/auth.service";
import type {
  AuctionWinner,
  BidderProfile,
  BidOutcome,
  BidRequest,
  BidResponse,
  LotStateMessage,
  PolicyAcceptPayload,
  PolicyAcceptResponse,
  PolicyStatusResponse,
  PublicLotDetail,
  VehicleAuctionDetail,
  VehicleStateMessage,
} from "../types";

/**
 * Llamadas del panel de puja al backend de Python, con las mismas rutas y cuerpos
 * que el front principal:
 *  - services/AuctionsServices.tsx (pushBidsAuctions, getAuctionById)
 *  - services/BatchAuctionsServices.ts (pushLotBid, getLotPolicyByUser, acceptLotPolicy, getPublicLotDetail)
 *  - services/UsersServices.tsx (getAuctionPolicyByUser, acceptAuctionPolicy)
 *  - services/WiningUsers.ts (getWinnerByVehicleId)
 *  - services/websocketGlobalsingleton.ts (estado inicial /ws/state/*)
 */
const root = createApi();
const vehiclesApi = createApi("/auctionsvehicles");
const lotsApi = createApi("/batchauctions");
const usersApi = createApi("/users");
const winnersApi = createApi("/userswining");

const bool = (v: unknown) => v === true;
const str = (v: unknown) => (typeof v === "string" ? v : "");

/** UserData trae más campos de los que tipa CurrentUser: se leen sin `any`. */
const toBidder = (raw: unknown): BidderProfile | null => {
  if (!raw || typeof raw !== "object") return null;
  const u = raw as Record<string, unknown>;
  if (typeof u.user_id !== "number") return null;
  const role = u.role && typeof u.role === "object" ? str((u.role as Record<string, unknown>).role_name) : "";
  return {
    userId: u.user_id,
    fullName: str(u.full_name),
    email: str(u.email),
    role,
    hasDeposit: bool(u.has_deposit),
    hasSignedDocument: bool(u.has_signed_document),
    acceptedTerms: bool(u.accepted_tyc),
    acceptedData: bool(u.accepted_data_protection),
    needsUpdate: bool(u.needs_update),
  };
};

const toNumber = (v: unknown, fallback = 0) => {
  const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : Number.NaN;
  return Number.isFinite(n) ? n : fallback;
};

/** Mensajes del motor de pujas (utilities/hot_state.py · _raise_business_error). */
const PRICE_MOVED_RE = /menor a la actual|precio|actualiz/i;
const CLOSED_RE = /no está activa|ya finalizó|no está disponible/i;
const POLICY_RE = /condiciones particulares/i;

const toBidOutcome = (error: unknown): BidOutcome => {
  const status = httpStatus(error);
  if (status === 401) {
    return { ok: false, sessionExpired: true, message: "Tu sesión venció. Vuelve a ingresar para pujar." };
  }
  if (!axios.isAxiosError(error) || !error.response) {
    return { ok: false, message: "No pudimos enviar tu puja. Revisa tu conexión e intenta de nuevo." };
  }
  const message = errorDetail(error, "Error al realizar la oferta");
  if (status === 403 && POLICY_RE.test(message)) return { ok: false, policyRequired: true, message };
  if (status === 400 && CLOSED_RE.test(message)) return { ok: false, closed: true, message };
  if (status === 400 && PRICE_MOVED_RE.test(message)) return { ok: false, priceMoved: true, message };
  return { ok: false, message };
};

/** Datos del dispositivo que el front principal guarda al aceptar condiciones (PendingPolicy.tsx). */
const clientMeta = async (): Promise<PolicyAcceptPayload> => {
  const ua = navigator.userAgent;
  const os = /Windows/i.test(ua)
    ? "Windows"
    : /Android/i.test(ua)
      ? "Android"
      : /iPhone|iPad|iPod/i.test(ua)
        ? "iOS"
        : /Mac OS X/i.test(ua)
          ? "Mac OS"
          : /Linux/i.test(ua)
            ? "Linux"
            : "";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\//.test(ua)
      ? "Opera"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : "";
  const device = /iPad|Tablet/i.test(ua) ? "Tablet" : /Mobi|Android|iPhone/i.test(ua) ? "Mobile" : "Desktop";
  // Mismo servicio de IP pública que el front principal; si falla, se registra vacía.
  let ip = "";
  try {
    const r = await fetch("https://api.ipify.org?format=json", { signal: AbortSignal.timeout(4000) });
    if (r.ok) ip = str(((await r.json()) as { ip?: unknown }).ip);
  } catch {
    /* sin IP */
  }
  return { ip, os, browser, device };
};

export const BiddingService = {
  /** Usuario de la sesión con los campos de requisitos; null = visitante. */
  async getBidder(): Promise<BidderProfile | null> {
    return toBidder(await AuthService.getCurrentUser());
  },

  /* ---------------- Vehículos ---------------- */

  /** Id del documento de condiciones particulares de la subasta (null = no tiene). */
  async getVehicleAuction(auctionId: number): Promise<VehicleAuctionDetail> {
    const { data } = await vehiclesApi.get<VehicleAuctionDetail>(`/auctions/${auctionId}`, {
      params: { include_vehicles: false },
    });
    return data;
  },

  async hasAcceptedVehiclePolicy(auctionId: number, userId: number): Promise<boolean> {
    try {
      const { data } = await usersApi.get<PolicyStatusResponse>(`/${auctionId}/${userId}/policy`);
      return data.policy === true;
    } catch {
      return false;
    }
  },

  async acceptVehiclePolicy(auctionId: number, userId: number): Promise<PolicyAcceptResponse> {
    const { data } = await usersApi.post<PolicyAcceptResponse>(`/${auctionId}/${userId}/policy`, await clientMeta());
    return data;
  },

  async getVehicleState(vehicleId: number): Promise<VehicleStateMessage | null> {
    const { data } = await root.get<VehicleStateMessage | Record<string, never>>(`/ws/state/vehicle/${vehicleId}`);
    return "type" in data ? (data as VehicleStateMessage) : null;
  },

  async placeVehicleBid(auctionId: number, vehicleId: number, body: BidRequest): Promise<BidOutcome> {
    try {
      const { data } = await vehiclesApi.post<BidResponse>(`/${auctionId}/vehicles/${vehicleId}/bids`, body);
      return data.success ? { ok: true } : { ok: false, message: "Error al realizar la oferta" };
    } catch (error) {
      return toBidOutcome(error);
    }
  },

  /** Ganador adjudicado. El back responde 404 si no hay ganador o si no es este usuario. */
  async getVehicleWinner(vehicleId: number): Promise<AuctionWinner | null> {
    try {
      const { data } = await winnersApi.get<AuctionWinner>(`/by-vehicle/${vehicleId}`);
      return data;
    } catch {
      return null;
    }
  },

  /* ---------------- Lotes ---------------- */

  async getLot(lotId: number): Promise<PublicLotDetail> {
    const { data } = await lotsApi.get<PublicLotDetail>(`/public/lot/${lotId}`);
    return data;
  },

  async hasAcceptedLotPolicy(batchAuctionId: number, userId: number): Promise<boolean> {
    try {
      const { data } = await lotsApi.get<PolicyStatusResponse>(`/public/lot-policy/${batchAuctionId}/${userId}`);
      return data.policy === true;
    } catch {
      return false;
    }
  },

  async acceptLotPolicy(batchAuctionId: number, userId: number): Promise<PolicyAcceptResponse> {
    const { data } = await lotsApi.post<PolicyAcceptResponse>(
      `/public/lot-policy/${batchAuctionId}/${userId}`,
      await clientMeta(),
    );
    return data;
  },

  async getLotState(lotId: number): Promise<LotStateMessage | null> {
    const { data } = await root.get<LotStateMessage | Record<string, never>>(`/ws/state/lot/${lotId}`);
    return "type" in data ? (data as LotStateMessage) : null;
  },

  async placeLotBid(batchAuctionId: number, lotId: number, body: BidRequest): Promise<BidOutcome> {
    try {
      const { data } = await lotsApi.post<BidResponse>(`/${batchAuctionId}/lots/${lotId}/bids`, body);
      return data.success ? { ok: true } : { ok: false, message: "Error al realizar la oferta" };
    } catch (error) {
      return toBidOutcome(error);
    }
  },
};

/** Documento de condiciones particulares (mismo enlace que PendingPolicy.tsx). */
export const policyDocumentUrl = (policyId: string) => `${API_URL}/nodes/download/${policyId}`;

export { toNumber as toBidNumber };
