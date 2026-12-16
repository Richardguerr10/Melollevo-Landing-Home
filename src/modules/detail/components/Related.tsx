import { LOTS_CATEGORY } from "@/shared/lib/categoryColors";
import type { ReactNode } from "react";

import gavelWhiteIcon from "@/assets/icons/icon-gavel-white.svg";
import packageIcon from "@/assets/icons/icon-package.svg";
import tireIcon from "@/assets/icons/icon-tire.svg";
import { ButtonLink } from "@/shared/ui/Button";
import { LineIcon } from "@/shared/ui/LineIcon";
import { CardShell, Media, PlateIcon, PriceBlock, Tag } from "@/modules/catalog";
import { useNow } from "@/shared/hooks/useNow";
import { formatCount, formatKm, plural } from "@/shared/lib/format";
import { findPartner } from "@/shared/lib/partners";
import { fromPublicId } from "@/shared/lib/publicId";
import { detailUrl, linkHandler, pageUrl } from "@/shared/lib/router";
import type { AuctionInfo, RelatedLot, RelatedVehicle } from "@/shared/api/types/landing";

import { auctionClock, titleCase } from "../detail";
import { DetailContainer } from "./DetailParts";

const useAuctionTimes = (auction: AuctionInfo) => {
  const clock = auctionClock(auction, useNow());
  // La tarjeta muestra "Abre en" / "Cierra en" sobre la foto con las mismas fechas de la subasta.
  return {
    startAt: clock.phase === "opens" ? clock.startAt : null,
    endAt: clock.phase === "ended" ? null : clock.endAt,
    live: clock.phase === "closes",
  };
};

const RelatedVehicleCard = ({ vehicle, auction }: { vehicle: RelatedVehicle; auction: AuctionInfo }) => {
  const { startAt, endAt, live } = useAuctionTimes(auction);
  const href = detailUrl("vehicle", vehicle.code);
  const partner = vehicle.partner ? (findPartner(vehicle.partner)?.name ?? titleCase(vehicle.partner)) : null;
  const specs = [formatKm(vehicle.mileage), vehicle.fuel_type ? titleCase(vehicle.fuel_type) : null].filter(Boolean).join(", ");
  return (
    <CardShell>
      <Media
        images={vehicle.photo ? [vehicle.photo] : []}
        alt={vehicle.title}
        favoriteId={`v${fromPublicId(vehicle.code) ?? vehicle.code}`}
        categoryId={auction.category_id}
        startAt={startAt}
        endAt={endAt}
      />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-col gap-0.5">
          <h3 className="font-display text-2xl leading-6 text-text-primary">{vehicle.title}</h3>
          <div className="flex min-h-[21.8px] min-w-0 items-center gap-1">
            {vehicle.subtitle && <p className="truncate text-sm text-text-secondary">{titleCase(vehicle.subtitle)}</p>}
            {vehicle.plate_digit !== null && vehicle.plate_digit !== undefined && vehicle.plate_digit !== "" && (
              <Tag>
                Placa terminada en <span className="font-semibold">{vehicle.plate_digit}</span>
              </Tag>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-label-s text-text-secondary">
          <span className="flex items-center gap-1.5">
            <img alt="" src={tireIcon} className="size-4" />
            {specs}
          </span>
          {vehicle.city && (
            <span className="flex items-center gap-1.5">
              <PlateIcon />
              {titleCase(vehicle.city)}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-[7.73px]">
          {vehicle.auction_label && <Tag>{vehicle.auction_label}</Tag>}
          {partner && <Tag>{partner}</Tag>}
        </div>
        <div className="h-px w-full bg-border-light" />
        <PriceBlock label="Precio base" price={vehicle.base_price} />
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

export const RelatedLotCard = ({ lot, auction }: { lot: RelatedLot; auction: AuctionInfo }) => {
  const { startAt, endAt, live } = useAuctionTimes(auction);
  const href = detailUrl("lot", lot.code);
  return (
    <CardShell>
      <Media
        images={lot.photo ? [lot.photo] : []}
        alt={lot.name}
        favoriteId={`l${fromPublicId(lot.code) ?? lot.code}`}
        categoryId={auction.category_id ?? LOTS_CATEGORY}
        startAt={startAt}
        endAt={endAt}
      />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <h3 className="font-display text-2xl leading-6 text-text-primary">{lot.name}</h3>
        <span className="flex items-center gap-1.5 text-label-s text-text-secondary">
          <img alt="" src={packageIcon} className="size-4 brightness-0 opacity-60" />
          {lot.vehicles_count} {plural(lot.vehicles_count, "vehículo", "vehículos")}
        </span>
        <div className="flex flex-wrap items-start gap-[7.73px]">
          <Tag icon={gavelWhiteIcon} tone="black">
            Lote
          </Tag>
          <Tag>
            <span className="text-[10px]">Subasta</span> #{auction.id}
          </Tag>
        </div>
        <div className="h-px w-full bg-border-light" />
        <PriceBlock label="Precio base" price={lot.base_price} />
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

/** Tarjeta oscura del final: "Subasta #457 · N vehículos en esta subasta". */
/** El listado /auctions es solo de vehículos; los lotes están en el catálogo del home. */
const listUrl = (noun: [string, string]) => (noun[0] === "lote" ? pageUrl("home", undefined, "catalog") : pageUrl("auctions"));

const AuctionPromoCard = ({ auction, total, noun }: { auction: AuctionInfo; total: number; noun: [string, string] }) => {
  const url = listUrl(noun);
  return (
    <div className="flex min-h-[320px] flex-col justify-between gap-6 rounded-xl bg-bg-dark p-6 text-white">
      <div className="flex flex-col gap-3">
        <p className="text-overline text-text-on-dark-muted">Subasta #{auction.id}</p>
        <p className="font-display text-[34px] leading-[34px] tracking-[0.3px]">
          {formatCount(total)} {plural(total, noun[0], noun[1])} en esta subasta
        </p>
        <p className="text-sm leading-[21px] text-white/70">
          {auction.name ? `${auction.name}. ` : ""}Mismo horario de cierre{auction.has_guarantee ? ", una sola garantía" : ""}.
        </p>
      </div>
      <ButtonLink variant="onDark" href={url} onClick={linkHandler(url)} className="self-start">
        Ver todos los {noun[1]}
      </ButtonLink>
    </div>
  );
};

const RelatedSection = ({
  title,
  total,
  noun,
  children,
}: {
  title: string;
  total: number;
  noun: [string, string];
  children: ReactNode;
}) => {
  const url = listUrl(noun);
  return (
    <section aria-labelledby="related-title" className="bg-surface-light px-5 py-14 md:px-[104px]">
      <DetailContainer className="flex flex-col gap-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="related-title" className="font-display text-[34px] leading-[36px] tracking-[0.3px] text-text-primary md:text-[40px] md:leading-[42px]">
            {title}
          </h2>
          <a
            href={url}
            onClick={linkHandler(url)}
            className="group/link inline-flex items-center gap-1.5 text-base font-medium text-text-primary hover:underline"
          >
            Ver los {formatCount(total)} {plural(total, noun[0], noun[1])}
            <LineIcon name="arrowRight" size={18} className="text-action-primary transition-transform group-hover/link:translate-x-0.5" />
          </a>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
      </DetailContainer>
    </section>
  );
};

export const RelatedVehicles = ({
  auction,
  items,
  total,
}: {
  auction: AuctionInfo;
  items: RelatedVehicle[];
  total: number;
}) => {
  if (items.length === 0) return null;
  const noun: [string, string] = ["vehículo", "vehículos"];
  return (
    <RelatedSection title={`Más vehículos de la subasta #${auction.id}`} total={total} noun={noun}>
      {items.slice(0, 3).map(v => (
        <RelatedVehicleCard key={v.code} vehicle={v} auction={auction} />
      ))}
      <AuctionPromoCard auction={auction} total={total} noun={noun} />
    </RelatedSection>
  );
};

export const RelatedLots = ({ auction, items, total }: { auction: AuctionInfo; items: RelatedLot[]; total: number }) => {
  if (items.length === 0) return null;
  const noun: [string, string] = ["lote", "lotes"];
  return (
    <RelatedSection title={`Más lotes y vehículos de la subasta #${auction.id}`} total={total} noun={noun}>
      {items.slice(0, 3).map(l => (
        <RelatedLotCard key={l.code} lot={l} auction={auction} />
      ))}
      <AuctionPromoCard auction={auction} total={total} noun={noun} />
    </RelatedSection>
  );
};
