import axios from "axios";

import { API_URL, LANDING_API_URL } from "@/shared/config/env";
import { cachedGet, createApi } from "@/shared/lib/http";
import type {
  DetailDocument,
  DetailPhoto,
  HelpfulResult,
  LandingTarget,
  LikeResult,
  LotDetail,
  LotVehicle,
  PostQuestionResult,
  QuestionSort,
  FavoritesResponse,
  QuestionsPage,
  VehicleDetail,
} from "@/shared/api/types/landing";

/**
 * API de la landing en el servicio Go (Melollevo_Go): /api/landing/*, mismo origen
 * y con la cookie de sesión. El POST de preguntas espera la respuesta del chatbot
 * (hasta ~20 s): timeout más largo que el resto.
 */
const api = createApi("", LANDING_API_URL);

/**
 * Las fotos y documentos llegan como rutas relativas del API de Python
 * ("/nodes/download/abc?attachment=false"): se completan con VITE_API_URL, igual
 * que legalDocs.service. Las URLs absolutas pasan tal cual.
 */
export const apiFileUrl = (path?: string | null): string | undefined => {
  if (!path) return undefined;
  if (/^(https?:)?\/\//i.test(path) || path.startsWith("data:") || path.startsWith("blob:")) return path;
  return `${API_URL}${path.startsWith("/") ? "" : "/"}${path}`;
};

const photos = (list: DetailPhoto[] | null | undefined): DetailPhoto[] =>
  (list ?? []).map(p => ({ url: apiFileUrl(p.url) ?? "" })).filter(p => p.url);

const documents = (list: DetailDocument[] | null | undefined): DetailDocument[] =>
  (list ?? []).map(d => ({ ...d, url: apiFileUrl(d.url) ?? null }));

const lotVehicle = (v: LotVehicle): LotVehicle => ({ ...v, photos: photos(v.photos), documents: documents(v.documents) });

/** Error de la landing con el código del API ("not_found", "unauthorized", "validation", "rate_limited"). */
export class LandingApiError extends Error {
  readonly status?: number;
  readonly code?: string;

  constructor(message: string, status?: number, code?: string) {
    super(message);
    this.name = "LandingApiError";
    this.status = status;
    this.code = code;
  }
}

const toApiError = (error: unknown, fallback: string): LandingApiError => {
  if (!axios.isAxiosError(error) || !error.response) return new LandingApiError(fallback);
  const { status, data } = error.response;
  const body = (data && typeof data === "object" ? data : {}) as { error?: string; message?: string };
  // En 5xx el mensaje puede ser técnico: se muestra el genérico.
  const message = status < 500 && body.message ? body.message : fallback;
  return new LandingApiError(message, status, body.error);
};

const call = async <T>(request: () => Promise<T>, fallback: string): Promise<T> => {
  try {
    return await request();
  } catch (error) {
    throw toApiError(error, fallback);
  }
};

const JSON_HEADERS = { "Content-Type": "application/json" };

export const LandingService = {
  async vehicle(code: string, options: { fresh?: boolean } = {}): Promise<VehicleDetail> {
    const data = await call(
      () => cachedGet<VehicleDetail>(api, `/vehicles/${encodeURIComponent(code)}`, {}, options),
      "No pudimos cargar el vehículo.",
    );
    return {
      ...data,
      photos: photos(data.photos),
      documents: documents(data.documents),
      auction: { ...data.auction, policy_url: apiFileUrl(data.auction?.policy_url) ?? null },
      related: (data.related ?? []).map(r => ({ ...r, photo: apiFileUrl(r.photo) ?? null })),
    };
  },

  async lot(code: string, options: { fresh?: boolean } = {}): Promise<LotDetail> {
    const data = await call(
      () => cachedGet<LotDetail>(api, `/lots/${encodeURIComponent(code)}`, {}, options),
      "No pudimos cargar el lote.",
    );
    return {
      ...data,
      vehicles: (data.vehicles ?? []).map(lotVehicle),
      documents: documents(data.documents),
      auction: { ...data.auction, policy_url: apiFileUrl(data.auction?.policy_url) ?? null },
      related: (data.related ?? []).map(r => ({ ...r, photo: apiFileUrl(r.photo) ?? null })),
    };
  },

  /** Una vista por visitante y día (el servicio Go deduplica con su propia cookie). */
  async trackView(target: LandingTarget, code: string): Promise<void> {
    await api.post("/views", { target, code }, { headers: JSON_HEADERS });
  },

  /** "Mis favoritos" (vehículos y lotes seguidos). Con sesión, del usuario; sin ella, de este navegador (cookie). */
  async favorites(): Promise<FavoritesResponse> {
    const data = await call(
      async () => (await api.get<FavoritesResponse>("/favorites")).data,
      "No pudimos cargar tus favoritos.",
    );
    return {
      items: data.items ?? [],
      lots: (data.lots ?? []).map(l => ({ ...l, photo: apiFileUrl(l.photo) ?? null })),
    };
  },

  /** "Seguir": funciona con o sin sesión. */
  like(target: LandingTarget, code: string, liked: boolean): Promise<LikeResult> {
    return call(
      async () => (await api.post<LikeResult>("/likes", { target, code, liked }, { headers: JSON_HEADERS })).data,
      "No pudimos guardar tu cambio.",
    );
  },

  questions(
    target: LandingTarget,
    code: string,
    { sort, limit, offset }: { sort: QuestionSort; limit: number; offset: number },
  ): Promise<QuestionsPage> {
    return call(
      async () => (await api.get<QuestionsPage>("/questions", { params: { target, code, sort, limit, offset } })).data,
      "No pudimos cargar los comentarios.",
    );
  },

  /** Publica una pregunta o respuesta. El chatbot contesta las preguntas (hasta ~20 s). */
  ask(input: { target: LandingTarget; code: string; body: string; parent_id?: number }): Promise<PostQuestionResult> {
    return call(
      async () =>
        (await api.post<PostQuestionResult>("/questions", input, { headers: JSON_HEADERS, timeout: 45_000 })).data,
      "No pudimos publicar tu comentario. Intenta de nuevo.",
    );
  },

  helpful(id: number): Promise<HelpfulResult> {
    return call(
      async () => (await api.post<HelpfulResult>(`/questions/${id}/helpful`, {}, { headers: { ...JSON_HEADERS, "X-Requested-With": "XMLHttpRequest" } })).data,
      "No pudimos registrar tu voto.",
    );
  },
};
