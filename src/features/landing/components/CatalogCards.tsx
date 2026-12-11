import checkIcon from "@/assets/icons/icon-check.svg";
import gavelIcon from "@/assets/icons/icon-gavel.svg";
import heartIcon from "@/assets/icons/icon-heart.svg";
import infoIcon from "@/assets/icons/icon-info.svg";
import packageIcon from "@/assets/icons/icon-package.svg";
import tireIcon from "@/assets/icons/icon-tire.svg";
import { ButtonLink } from "@/components/ui/Button";
import { useNow } from "@/hooks/useNow";
import { countdownParts, pad2, parseDateTime } from "@/lib/dates";
import { formatKm, formatPrice } from "@/lib/format";
import { rememberRedirect, routes } from "@/lib/links";
import type { OnlineVehicle, PublicLot } from "@/types/api";

import { useFavorites } from "../hooks/useFavorites";

/* ---------- piezas comunes de la tarjeta (Vehicle Card 60:168) ---------- */

const CardShell = ({ children }: { children: React.ReactNode }) => (
  <article className="group/card flex flex-col overflow-hidden rounded-xl border border-border-light bg-surface-light shadow-card transition duration-200 ease-out motion-safe:hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(0,0,0,0.12)]">
    {children}
  </article>
);

/** Cuenta regresiva sobre la foto: "Abre en" (programado) o "Cierra en" (en vivo). */
const MediaCountdown = ({ startAt, endAt }: { startAt: Date | null; endAt: Date | null }) => {
  const now = useNow();
  const opens = startAt && startAt.getTime() > now;
  const target = opens ? startAt : endAt;
  if (!target || target.getTime() <= now) return null;
  const p = countdownParts(target, now);
  const units = [
    [p.days, p.days === 1 ? "día" : "días"],
    [p.hours, "horas"],
    [p.minutes, "min"],
    [p.seconds, "seg"],
  ] as const;
  return (
    <div className="absolute left-4 top-[123px] flex flex-col gap-[3px]">
      <p className="text-[13px] font-bold leading-[18px] text-white">{opens ? "Abre en:" : "Cierra en:"}</p>
      <div className="flex gap-1.5" role="timer" aria-live="off">
        {units.map(([value, label]) => (
          <div
            key={label}
            className="flex h-[42px] w-[45px] flex-col items-center justify-center rounded-[5px] border border-[#616161] bg-[#1e1e1eb3] text-center text-white backdrop-blur-[2px]"
          >
            <span className="-mb-1 text-[15px] font-semibold leading-5 tabular-nums">{pad2(value)}</span>
            <span className="text-[10px] font-medium leading-[18px]">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const Media = ({
  image,
  alt,
  favoriteId,
  startAt,
  endAt,
}: {
  image?: string;
  alt: string;
  favoriteId: string;
  startAt: Date | null;
  endAt: Date | null;
}) => {
  const { isFavorite, toggle } = useFavorites();
  const fav = isFavorite(favoriteId);
  return (
    <div className="relative h-[198px] w-full overflow-hidden bg-surface-light-2">
      {image && (
        <img
          alt={alt}
          src={image}
          loading="lazy"
          className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-out motion-safe:group-hover/card:scale-[1.04]"
        />
      )}
      <div className="absolute inset-x-0 bottom-0 h-[125px] bg-gradient-to-b from-transparent from-[1.2%] to-black/55 to-[68.4%]" />
      <button
        type="button"
        onClick={() => toggle(favoriteId)}
        aria-pressed={fav}
        aria-label={fav ? "Quitar de favoritos" : "Guardar en favoritos"}
        className={`absolute right-2.5 top-3 flex size-9 items-center justify-center rounded-full transition duration-150 active:scale-90 ${
          fav ? "bg-action-primary" : "bg-surface-light hover:bg-surface-light-2"
        }`}
      >
        {/* key: al marcar se vuelve a montar y "late" una vez */}
        <img
          key={fav ? "on" : "off"}
          alt=""
          src={heartIcon}
          className={`size-[18px] ${fav ? "brightness-0 invert motion-safe:animate-heart-pop" : ""}`}
        />
      </button>
      <MediaCountdown startAt={startAt} endAt={endAt} />
    </div>
  );
};

const Tag = ({
  icon,
  children,
  tone = "neutral",
}: {
  icon?: string;
  children: React.ReactNode;
  tone?: "teal" | "neutral";
}) => (
  <span
    className={`flex items-center gap-[3.866px] rounded-full px-[7.731px] py-[2.899px] text-[11.597px] leading-[15.463px] whitespace-nowrap ${
      tone === "teal" ? "bg-info-teal text-info-teal-ink" : "bg-surface-light-2 text-text-secondary"
    }`}
  >
    {icon && <img alt="" src={icon} className="size-[11.597px]" />}
    {children}
  </span>
);

/** Ícono de ubicación del diseño (110:4608): placa con cuatro puntos. */
const PlateIcon = () => (
  <span className="flex size-4 items-center justify-center" aria-hidden>
    <span className="relative h-[10.18px] w-4 rounded-[2.9px] border-[1.455px] border-text-tertiary">
      {[
        "left-[1.5px] top-[1px]",
        "right-[1.5px] top-[1px]",
        "left-[1.5px] bottom-[1px]",
        "right-[1.5px] bottom-[1px]",
      ].map(pos => (
        <span key={pos} className={`absolute size-[1.4px] rounded-full bg-text-tertiary ${pos}`} />
      ))}
    </span>
  </span>
);

const PriceBlock = ({ label, price, hint }: { label: string; price?: number | null; hint?: string }) => (
  <div className="flex items-center justify-between">
    <div className="flex flex-col gap-1">
      <p className="text-caption text-text-tertiary">{label}</p>
      <p className="text-[22px] font-bold leading-7 text-text-primary">{formatPrice(price)}</p>
    </div>
    {hint && (
      <span className="group relative" tabIndex={0} aria-label={hint}>
        <img alt="" src={infoIcon} className="size-[18px]" />
        <span
          role="tooltip"
          className="pointer-events-none absolute bottom-[calc(100%+8px)] right-0 z-10 w-56 rounded-lg bg-text-primary px-3 py-2 text-caption text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus:opacity-100"
        >
          {hint}
        </span>
      </span>
    )}
  </div>
);

/* ---------- Vehículo ---------- */

/**
 * El backend trae marca, línea y año por separado. La línea mezcla modelo y versión
 * ("Land Cruiser 4.5 Estacas 4x4"): el modelo son las primeras palabras hasta la
 * primera que empieza por número (cilindraje), como mínimo una y máximo tres.
 * → título "Toyota Land Cruiser 2015", versión "4.5 Estacas 4x4".
 */
const splitTitle = (v: OnlineVehicle) => {
  const words = (v.line ?? "").trim().split(/\s+/).filter(Boolean);
  let cut = words.findIndex((w, i) => i > 0 && /^\d/.test(w));
  if (cut === -1) cut = Math.min(words.length, 1);
  cut = Math.min(cut, 3);
  const title = [v.brand, ...words.slice(0, cut), v.model].filter(Boolean).join(" ");
  return { title, version: words.slice(cut).join(" ") };
};

export const VehicleCard = ({ vehicle, hasGuarantee }: { vehicle: OnlineVehicle; hasGuarantee: boolean }) => {
  const { title, version } = splitTitle(vehicle);
  const d = vehicle.auction_details;
  const href = routes.vehicleDetail(vehicle.vehicleId);
  const specs = [vehicle.mileage != null ? formatKm(vehicle.mileage) : null, vehicle.fuel_type]
    .filter(Boolean)
    .join(", ");

  return (
    <CardShell>
      <Media
        image={vehicle.images?.[0]?.src ?? undefined}
        alt={title}
        favoriteId={`v${vehicle.vehicleId}`}
        startAt={parseDateTime(d?.start_date, d?.start_time)}
        endAt={parseDateTime(d?.end_date, d?.end_time)}
      />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-col gap-0.5">
          <h3 className="font-display text-2xl leading-6 text-text-primary">{title}</h3>
          <p className="truncate text-sm text-text-secondary">{version || " "}</p>
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-label-s text-text-secondary">
          {specs && (
            <span className="flex items-center gap-1.5">
              <img alt="" src={tireIcon} className="size-4" />
              {specs}
            </span>
          )}
          {vehicle.registrationCity && (
            <span className="flex items-center gap-1.5">
              <PlateIcon />
              {vehicle.registrationCity}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-start justify-between gap-1">
          <Tag icon={gavelIcon} tone="teal">
            {vehicle.category_name || "Subasta"}
          </Tag>
          {vehicle.auction_id ? <Tag>Evento: #{vehicle.auction_id}</Tag> : null}
          {hasGuarantee && <Tag icon={checkIcon}>Depósito</Tag>}
        </div>
        <div className="h-px w-full bg-border-light" />
        <PriceBlock
          label="Precio base"
          price={vehicle.initialValue}
          hint={
            vehicle.commercialValue
              ? `Precio de referencia de mercado (Datacarro): ${formatPrice(vehicle.commercialValue)}`
              : "Precio desde el que arranca la puja."
          }
        />
        <ButtonLink variant="secondary" href={href} onClick={() => rememberRedirect(href)} className="mt-auto w-full">
          Ver vehículo
        </ButtonLink>
      </div>
    </CardShell>
  );
};

/* ---------- Lote ---------- */

export const LotCard = ({ lot }: { lot: PublicLot }) => {
  const href = routes.lotDetail(lot.lot_id);
  return (
    <CardShell>
      <Media
        image={lot.images?.[0]}
        alt={lot.lot_name}
        favoriteId={`l${lot.lot_id}`}
        startAt={parseDateTime(lot.start_date, lot.start_time)}
        endAt={parseDateTime(lot.end_date, lot.end_time)}
      />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-col gap-0.5">
          <h3 className="font-display text-2xl leading-6 text-text-primary">{lot.lot_name}</h3>
          <p className="truncate text-sm text-text-secondary">{lot.lot_type_name || "Lote de vehículos"}</p>
        </div>
        <span className="flex items-center gap-1.5 text-label-s text-text-secondary">
          <img alt="" src={packageIcon} className="size-4 brightness-0 opacity-60" />
          {lot.vehicles_count} {lot.vehicles_count === 1 ? "vehículo" : "vehículos"}
        </span>
        <div className="flex flex-wrap items-start gap-1.5">
          <Tag icon={gavelIcon} tone="teal">
            Lote
          </Tag>
          {lot.batch_auction_id ? <Tag>Evento: #{lot.batch_auction_id}</Tag> : null}
        </div>
        <div className="h-px w-full bg-border-light" />
        <PriceBlock
          label="Precio base"
          price={lot.base_price}
          hint={
            lot.market_price
              ? `Suma del precio de mercado (Datacarro) de los vehículos: ${formatPrice(lot.market_price)}`
              : undefined
          }
        />
        <ButtonLink variant="secondary" href={href} onClick={() => rememberRedirect(href)} className="mt-auto w-full">
          Ver lote
        </ButtonLink>
      </div>
    </CardShell>
  );
};

export const CardSkeleton = () => (
  <div className="flex h-[474px] animate-pulse flex-col overflow-hidden rounded-xl border border-border-light bg-surface-light">
    <div className="h-[198px] bg-surface-light-2" />
    <div className="flex flex-col gap-3 p-4">
      <div className="h-6 w-2/3 rounded bg-surface-light-2" />
      <div className="h-4 w-1/2 rounded bg-surface-light-2" />
      <div className="h-4 w-3/4 rounded bg-surface-light-2" />
    </div>
  </div>
);
