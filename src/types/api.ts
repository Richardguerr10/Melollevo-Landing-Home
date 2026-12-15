/**
 * Contratos del backend que consume la landing. Campos tomados de los schemas de
 * Melollevo (app/schemas/auction.py, batch_auction.py) y de los tipos del front
 * principal (types/auctionsTypes.tsx, batchAuctionsTypes.tsx, Banners.ts).
 */

export type AuctionStatus = "en_linea" | "programada" | string;
export type AuctionType = "publica" | "privada_con_home" | "privada_sin_home" | string;

interface EventSchedule {
  pre_start_date?: string | null;
  pre_start_time?: string | null;
  pre_end_date?: string | null;
  pre_end_time?: string | null;
  start_date: string;
  start_time: string;
  end_date: string;
  end_time: string;
}

interface Paginated {
  need_refresh?: boolean;
  total_items: number;
  current_page: number;
  total_pages: number;
  items_per_page: number;
  has_next: boolean;
  has_previous: boolean;
  has_active_auctions?: boolean;
}

/** GET /auctionsvehicles/auctions/active */
export interface Auction extends EventSchedule {
  auction_id: number;
  status: AuctionStatus;
  category_id: number | null;
  category_name: string | null;
  auction_name: string;
  auction_description?: string | null;
  auction_image_id?: string | null;
  auction_type?: AuctionType;
  has_guarantee?: boolean;
  total_commercial_value?: number;
  vehicles_count: number;
  total_bids?: number;
  vehicle_ids?: number[];
  imageSrc?: string | null;
}

export interface AuctionList extends Paginated {
  auctions: Auction[];
}

/** GET /batchauctions/public/active */
export interface BatchAuction extends EventSchedule {
  batch_auction_id: number;
  status: AuctionStatus;
  category_id: number | null;
  category_name: string | null;
  auction_name: string;
  auction_description?: string | null;
  auction_type?: AuctionType;
  has_guarantee?: boolean;
  lot_ids?: number[];
  lots_count: number;
  total_base_value?: number;
  total_bids?: number;
  imageSrc?: string | null;
}

export interface BatchAuctionList extends Paginated {
  auctions: BatchAuction[];
}

/** Vehículo de GET /auctionsvehicles/vehicles/online */
export interface OnlineVehicle {
  vehicleId: number;
  licensePlate?: string;
  brand: string;
  line: string;
  model: number;
  registrationCity?: string | null;
  /** Empresa dueña (texto de BD). */
  company?: string | null;
  registrationDepartment?: string | null;
  status?: string;
  category_id?: number | null;
  category_name?: string | null;
  auction_id?: number | null;
  mileage?: number | null;
  commercialValue?: number | null;
  initialValue?: number | null;
  fuel_type?: string | null;
  images?: Array<{ src: string }>;
  auction_details?: EventSchedule & { status?: AuctionStatus };
}

export interface OnlineVehiclesResponse {
  vehicles: OnlineVehicle[];
  total: number;
  page: number;
  pages: number;
  auctionStatus?: boolean;
  auctionId?: number;
}

export interface OnlineVehiclesQuery {
  auction_id?: number;
  brand?: string;
  /** Tipo de vehículo (vehicle_class): un valor de FilterOptions.vehicle_classes; no distingue mayúsculas. */
  model?: string;
  category?: number;
  include_images?: boolean;
  /** Texto libre: marca, línea, año o placa. */
  search?: string;
  /** Empresa dueña ("En alianza con"): `key` de /vehicles/companies. */
  company?: string;
  skip?: number;
  limit?: number;
}

/** GET /auctionsvehicles/vehicles/filter-options (las llaves sin valores no vienen). */
export interface FilterOptions {
  brands?: string[];
  /** DISTINCT de vehicle_class en BD, capitalizado ("Camioneta", "Sedan"…). */
  vehicle_classes?: string[];
  models?: string[];
  cities?: string[];
}

/** Item de GET /auctionsvehicles/auctions/active/previews */
/** Empresa dueña de vehículos publicados ("En alianza con"). */
export interface CompanyEntry {
  /** Clave normalizada (mayúsculas, sin tildes): se manda en ?company=. */
  key: string;
  /** Nombre de tbl_companies si está registrada; si no, la clave. */
  name: string;
  /** Logo configurado en tbl_companies.logo_url. */
  logo_url: string | null;
  vehicles_count: number;
}

export interface AuctionPreview {
  auction_id: number;
  /** Empresas del evento, de más a menos vehículos. */
  companies: CompanyEntry[];
  vehicles_count: number | null;
  min_initial_value: number | null;
  /** Primera foto de los primeros vehículos (URLs absolutas). */
  images: string[];
  /** Subasta privada a la que el usuario no tiene acceso: viene sin datos. */
  restricted: boolean;
}

/** Lote de GET /batchauctions/public/active-lots y /public/auction/{id}/lots */
export interface PublicLot {
  lot_id: number;
  lot_name: string;
  lot_type_name?: string;
  status_name?: string;
  base_price: number;
  current_price?: number;
  vehicles_count: number;
  bids_count?: number;
  market_price?: number;
  images?: string[];
  batch_auction_id?: number | null;
  batch_auction_name?: string | null;
  start_date?: string | null;
  start_time?: string | null;
  end_date?: string | null;
  end_time?: string | null;
}

export interface PublicLotsResponse {
  lots: PublicLot[];
  total_items: number;
  current_page: number;
  total_pages: number;
  has_next: boolean;
}

/** GET /banners/ */
export interface Banner {
  image_id: number;
  name_image: string;
  image_url: string;
  redirect_key?: string | null;
  redirect_file_url?: string | null;
}

/** GET /auth/get-current-user */
export interface CurrentUser {
  user_id: number;
  full_name: string;
  email: string;
  role: { role_name: string };
}

/*
 * Listado de subastas (features/auctions): filtros que /vehicles/online ya acepta
 * y que el home no usa. Se agregan por fusión de interfaces para no tocar las de arriba.
 */
export interface OnlineVehiclesQuery {
  /** Ciudad de matrícula (ILIKE). */
  city?: string;
  /** Año del modelo, inclusive. */
  min_year?: number;
  max_year?: number;
  /** Kilometraje, inclusive. */
  min_mileage?: number;
  max_mileage?: number;
  /** Precio base (initial_base_value), inclusive. */
  min_base_price?: number;
  max_base_price?: number;
  fuel_type?: string;
  traction_type?: string;
  body_type?: string;
  transmission_type?: string;
  /** Último dígito de la placa (0–9). */
  plate_digit?: number;
}

export interface FilterOptions {
  fuel_types?: string[];
  traction_types?: string[];
  transmission_types?: string[];
  body_types?: string[];
}
