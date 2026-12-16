/**
 * Contrato del API de la landing (servicio Go, /api/landing/*): detalle público de
 * vehículos y lotes, vistas, "me gusta" y preguntas/comentarios.
 *
 * Las URLs de fotos y documentos llegan como rutas RELATIVAS del API de Python
 * ("/nodes/download/abc?attachment=false"); el servicio las completa con API_URL.
 */

export type AuctionStatus = "en_transicion" | "programada" | "en_linea" | "finalizada";

/** Subasta a la que pertenece el vehículo o el lote. Fechas en ISO 8601. */
export interface AuctionInfo {
  id: number;
  name: string;
  type: string;
  status: AuctionStatus;
  pre_start: string;
  pre_end: string;
  start: string;
  end: string;
  has_guarantee: boolean;
  /** Categoría (tbl_categories): 1 Vehículos, 2 Litigios, 3 Lotes, 4 Solvencia. Da el color. */
  category_id?: number;
  guarantee_amount?: number | null;
  bid_increment: number;
  policy_url?: string | null;
}

export interface VehicleSpecs {
  brand: string;
  line: string;
  model_year?: number | null;
  vehicle_class?: string | null;
  body_type?: string | null;
  condition?: string | null;
  mileage: number;
  color?: string | null;
  fuel_type?: string | null;
  engine_cc?: number | null;
  transmission?: string | null;
  traction?: string | null;
  service_type?: string | null;
  registration_city?: string | null;
  plate_digit?: string | number | null;
  /** Pueden llegar como texto ("4"). */
  doors?: number | string | null;
  passengers?: number | string | null;
}

export interface DetailPhoto {
  url: string;
}

export type DocumentKind = "policy" | "appraisal" | "other";

export interface DetailDocument {
  name: string;
  kind: DocumentKind;
  url?: string | null;
  locked?: boolean;
}

export interface RelatedVehicle {
  code: string;
  title: string;
  subtitle?: string | null;
  mileage: number;
  fuel_type?: string | null;
  city?: string | null;
  partner?: string | null;
  plate_digit?: string | number | null;
  base_price: number;
  photo?: string | null;
  auction_label?: string | null;
}

export interface VehicleDetail {
  code: string;
  title: string;
  partner?: string | null;
  description?: string | null;
  base_price: number;
  specs: VehicleSpecs;
  photos: DetailPhoto[];
  documents: DetailDocument[];
  /** Conteo heredado; se ignora si viene `likes`. */
  followers?: number;
  views: number;
  likes: number;
  liked_by_me: boolean;
  /** Comentarios publicados, respuestas incluidas (= `comments` de /questions). */
  questions_count: number;
  auction: AuctionInfo;
  related: RelatedVehicle[];
  related_total: number;
}

export interface LotVehicle {
  code: string;
  title: string;
  plate: string;
  partner?: string | null;
  description?: string | null;
  base_price: number;
  specs: VehicleSpecs;
  photos: DetailPhoto[];
  documents: DetailDocument[];
}

export interface RelatedLot {
  code: string;
  name: string;
  vehicles_count: number;
  base_price: number;
  photo?: string | null;
}

export interface LotDetail {
  code: string;
  name: string;
  type?: string | null;
  status: string;
  status_name: string;
  base_price: number;
  partner?: string | null;
  vehicles: LotVehicle[];
  auction: AuctionInfo;
  documents: DetailDocument[];
  views: number;
  likes: number;
  liked_by_me: boolean;
  questions_count: number;
  related: RelatedLot[];
  related_total: number;
}

export type LandingTarget = "vehicle" | "lot";

export interface LikeResult {
  liked: boolean;
  likes: number;
}

export type QuestionStatus = "published" | "pending";

export interface QuestionItem {
  id: number;
  parent_id?: number | null;
  author_name: string;
  official: boolean;
  bot: boolean;
  body: string;
  status: QuestionStatus;
  helpful_count: number;
  voted_by_me: boolean;
  mine: boolean;
  created_at: string;
  replies?: QuestionItem[];
}

export interface QuestionsPage {
  /** Hilos principales publicados (paginación). */
  total: number;
  /** Todos los comentarios publicados, respuestas incluidas ("Ver los N comentarios"). */
  comments: number;
  items: QuestionItem[];
}

export type QuestionSort = "recent" | "helpful";

export interface PostQuestionResult {
  item: QuestionItem;
  answer?: QuestionItem | null;
  pending: boolean;
}

export interface HelpfulResult {
  voted: boolean;
  helpful_count: number;
}

/** "Mis favoritos" (servicio Go): lo que sigue el visitante, del más reciente al más antiguo. */
export interface FavoriteItem {
  target: LandingTarget;
  code: string;
  liked_at: string;
}

/** Tarjeta de un lote seguido que sigue siendo público. */
export interface FavoriteLot extends RelatedLot {
  auction: AuctionInfo;
}

export interface FavoritesResponse {
  items: FavoriteItem[];
  lots: FavoriteLot[];
}
