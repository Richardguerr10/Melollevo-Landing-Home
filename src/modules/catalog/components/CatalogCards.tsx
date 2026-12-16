import { categoryColor, LOTS_CATEGORY } from "@/shared/lib/categoryColors";
import { useState } from "react";

import caretLeftWhite from "@/assets/icons/icon-caret-left-white.svg";
import checkIcon from "@/assets/icons/icon-check.svg";
import gavelWhiteIcon from "@/assets/icons/icon-gavel-white.svg";
import gavelIcon from "@/assets/icons/icon-gavel.svg";
import heartIcon from "@/assets/icons/icon-heart.svg";
import infoIcon from "@/assets/icons/icon-info.svg";
import packageIcon from "@/assets/icons/icon-package.svg";
import tireIcon from "@/assets/icons/icon-tire.svg";
import { ButtonLink } from "@/shared/ui/Button";
import { useNow } from "@/shared/hooks/useNow";
import { countdownParts, pad2, parseDateTime } from "@/shared/lib/dates";
import { formatKm, formatPrice } from "@/shared/lib/format";
import { routes } from "@/shared/lib/links";
import { linkHandler } from "@/shared/lib/router";
import type { OnlineVehicle, PublicLot } from "@/shared/api/types/api";

import { useFavorites } from "@/modules/favorites";

/* ---------- piezas comunes de la tarjeta (Card v3.1, 174:3184) ---------- */

export const CardShell = ({ children }: { children: React.ReactNode }) => (
  <article className="group/card flex flex-col overflow-hidden rounded-xl border border-border-light bg-surface-light shadow-card transition duration-200 ease-out motion-safe:hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(0,0,0,0.12)]">
    {children}
  </article>
);

/** Cuenta regresiva sobre la foto: "Abre en" (programado) o "Cierra en" (en vivo). */
const MediaCountdown = ({
  startAt,
  endAt,
  categoryId,
}: {
  startAt: Date | null;
  endAt: Date | null;
  categoryId: number | null | undefined;
}) => {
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
            className={`flex h-[42px] w-[45px] flex-col items-center justify-center rounded-[5px] border text-center text-white backdrop-blur-[2px] ${
              categoryColor(categoryId).glass
            }`}
          >
            <span className="-mb-1 text-[15px] font-semibold leading-5 tabular-nums">{pad2(value)}</span>
            <span className="text-[10px] font-medium leading-[18px]">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const Media = ({
  images,
  alt,
  favoriteId,
  startAt,
  endAt,
  categoryId,
}: {
  images: string[];
  alt: string;
  favoriteId: string;
  startAt: Date | null;
  endAt: Date | null;
  /** Categoría de la subasta: color de la cuenta regresiva ("Abre en" / "Cierra en"). */
  categoryId?: number | null;
}) => {
  const { isFavorite, toggle } = useFavorites();
  const fav = isFavorite(favoriteId);
  const [index, setIndex] = useState(0);
  const count = images.length;
  const go = (step: number) => setIndex(i => (i + step + count) % count);
  return (
    <div className="relative h-[198px] w-full overflow-hidden bg-surface-light-2">
      {count > 0 && (
        <img
          key={images[index]}
          alt={count > 1 ? `${alt} (foto ${index + 1} de ${count})` : alt}
          src={images[index]}
          loading="lazy"
          className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-out motion-safe:group-hover/card:scale-[1.04]"
        />
      )}
      <div className="absolute inset-x-0 bottom-0 h-[125px] bg-gradient-to-b from-transparent from-[1.2%] to-black/55 to-[68.4%]" />
      {count > 1 && (
        <>
          {(["prev", "next"] as const).map(dir => (
            <button
              key={dir}
              type="button"
              onClick={() => go(dir === "next" ? 1 : -1)}
              aria-label={dir === "next" ? "Foto siguiente" : "Foto anterior"}
              className={`absolute top-[88px] flex size-[22px] items-center justify-center rounded-full bg-black/50 transition-colors hover:bg-black/70 ${
                dir === "next" ? "right-2" : "left-2"
              }`}
            >
              <img alt="" src={caretLeftWhite} className={`size-4 ${dir === "next" ? "rotate-180" : ""}`} />
            </button>
          ))}
          <div className="absolute right-[7px] top-[181px] flex items-center gap-[2.133px]" aria-hidden>
            {images.slice(0, 4).map((src, i) => (
              <span
                key={src + i}
                className={`h-[4.8px] rounded-[2.667px] transition-all ${
                  i === Math.min(index, 3) ? "w-[19.2px] bg-[#d9d9d9]" : "w-[10.133px] bg-white/50"
                }`}
              />
            ))}
          </div>
        </>
      )}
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
      <MediaCountdown startAt={startAt} endAt={endAt} categoryId={categoryId} />
    </div>
  );
};

type TagTone = "teal" | "red" | "black" | "neutral";

const TAG_TONES: Record<TagTone, string> = {
  teal: "bg-info-teal text-info-teal-ink",
  red: "bg-[#ea5454] text-white",
  black: "bg-black text-white",
  neutral: "bg-surface-light-2 text-text-secondary",
};

/**
 * Etiqueta de la categoría de la subasta (v3.1): Subasta (teal), Litigio (rojo) y
 * Lote (negro). Los ids son los de tbl_categories (ver shared/lib/categoryColors.ts).
 */
const CATEGORY_TAGS: Record<number, { label: string; tone: TagTone }> = {
  1: { label: "Subasta", tone: "teal" },
  2: { label: "Litigio", tone: "red" },
  3: { label: "Lote", tone: "black" },
  4: { label: "Solvencia", tone: "teal" },
};

const CategoryTag = ({ id, name }: { id?: number | null; name?: string | null }) => {
  const tag = (id != null && CATEGORY_TAGS[id]) || { label: name?.replace(/^subasta\s+/i, "") || "Subasta", tone: "teal" as const };
  return (
    <Tag icon={tag.tone === "teal" ? gavelIcon : gavelWhiteIcon} tone={tag.tone}>
      {tag.label}
    </Tag>
  );
};

/** "Subasta #457": la palabra va un punto más pequeña que el número. */
export const AuctionTag = ({ id }: { id: number }) => (
  <Tag>
    <span className="text-[10px]">Subasta</span> #{id}
  </Tag>
);

export const Tag = ({
  icon,
  children,
  tone = "neutral",
}: {
  icon?: string;
  children: React.ReactNode;
  tone?: TagTone;
}) => (
  <span
    className={`flex items-center justify-center gap-[3.866px] rounded-full px-[7.731px] py-[2.899px] text-[11.597px] leading-[15.463px] whitespace-nowrap ${TAG_TONES[tone]}`}
  >
    {icon && <img alt="" src={icon} className="size-[11.597px]" />}
    {children}
  </span>
);

/** Ícono de ubicación del diseño (110:4608): placa con cuatro puntos. */
export const PlateIcon = () => (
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

export const PriceBlock = ({ label, price, hint }: { label: string; price?: number | null; hint?: string }) => (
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

/** Último dígito de la placa ("Placa terminada en 0"): sirve para planear el pico y placa. */
const plateDigit = (plate?: string) => plate?.trim().match(/(\d)\D*$/)?.[1];

/** "Cierra en" (en vivo) → Pujar ahora, primario; "Abre en" o sin horario → Ver vehículo. */
const isLiveNow = (startAt: Date | null, endAt: Date | null, now: number) =>
  !!endAt && endAt.getTime() > now && (!startAt || startAt.getTime() <= now);

export const VehicleCard = ({ vehicle, hasGuarantee }: { vehicle: OnlineVehicle; hasGuarantee: boolean }) => {
  const now = useNow();
  const { title, version } = splitTitle(vehicle);
  const d = vehicle.auction_details;
  const startAt = parseDateTime(d?.start_date, d?.start_time);
  const endAt = parseDateTime(d?.end_date, d?.end_time);
  const live = isLiveNow(startAt, endAt, now);
  const href = routes.vehicleDetail(vehicle.vehicleId);
  const digit = plateDigit(vehicle.licensePlate);
  const specs = [vehicle.mileage != null ? formatKm(vehicle.mileage) : null, vehicle.fuel_type]
    .filter(Boolean)
    .join(", ");

  return (
    <CardShell>
      <Media
        images={(vehicle.images ?? []).map(i => i.src).filter(Boolean)}
        alt={title}
        favoriteId={`v${vehicle.vehicleId}`}
        categoryId={vehicle.category_id}
        startAt={startAt}
        endAt={endAt}
      />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-col gap-0.5">
          <h3 className="font-display text-2xl leading-6 text-text-primary">{title}</h3>
          <div className="flex min-h-[21.8px] min-w-0 items-center gap-1">
            {version && <p className="truncate text-sm text-text-secondary">{version}</p>}
            {digit && (
              <Tag>
                Placa terminada en <span className="font-semibold">{digit}</span>
              </Tag>
            )}
          </div>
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
        <div className="grid grid-cols-3 gap-x-[9px] gap-y-[7.73px]">
          <CategoryTag id={vehicle.category_id} name={vehicle.category_name} />
          {vehicle.company ? (
            <Tag>
              <span className="truncate">{vehicle.company}</span>
            </Tag>
          ) : (
            <span />
          )}
          {hasGuarantee ? (
            <span className="justify-self-start">
              <Tag icon={checkIcon}>Deposito</Tag>
            </span>
          ) : (
            <span />
          )}
          {vehicle.auction_id ? (
            <span className="col-span-3 justify-self-start">
              <AuctionTag id={vehicle.auction_id} />
            </span>
          ) : null}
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
        <ButtonLink
          variant={live ? "primary" : "secondary"}
          href={href}
          onClick={linkHandler(href)}
          className={`mt-auto w-full ${live ? "!px-5 !py-3" : ""}`}
        >
          {live ? "Pujar ahora" : "Ver vehículo"}
        </ButtonLink>
      </div>
    </CardShell>
  );
};

/* ---------- Lote ---------- */

export const LotCard = ({ lot }: { lot: PublicLot }) => {
  const now = useNow();
  const href = routes.lotDetail(lot.lot_id);
  const startAt = parseDateTime(lot.start_date, lot.start_time);
  const endAt = parseDateTime(lot.end_date, lot.end_time);
  const live = isLiveNow(startAt, endAt, now);
  return (
    <CardShell>
      <Media
        images={(lot.images ?? []).filter(Boolean)}
        alt={lot.lot_name}
        favoriteId={`l${lot.lot_id}`}
        categoryId={LOTS_CATEGORY}
        startAt={startAt}
        endAt={endAt}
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
        <div className="flex flex-wrap items-start gap-[7.73px]">
          <Tag icon={gavelWhiteIcon} tone="black">
            Lote
          </Tag>
          {lot.batch_auction_id ? <AuctionTag id={lot.batch_auction_id} /> : null}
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
        <ButtonLink
          variant={live ? "primary" : "secondary"}
          href={href}
          onClick={linkHandler(href)}
          className={`mt-auto w-full ${live ? "!px-5 !py-3" : ""}`}
        >
          {live ? "Pujar ahora" : "Ver lote"}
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
