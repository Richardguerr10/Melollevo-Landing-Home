import { useEffect, useRef, useState } from "react";

import { LineIcon } from "@/components/ui/LineIcon";
import { BidPanel } from "@/features/detail/bidding/BidPanel";
import { useFavoritesSync } from "@/features/landing/hooks/useFavorites";
import { Footer, WhatsappFab } from "@/features/landing/sections/Footer";
import { Header } from "@/features/landing/sections/Header";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { scrollChildIntoView, useDragScroll } from "@/hooks/useDragScroll";
import { formatKm, formatPrice } from "@/lib/format";
import { useRouteCode } from "@/lib/router";
import { LandingService } from "@/services/landing.service";
import type { LotDetail, LotVehicle } from "@/types/landing";

import { Chip, DetailContainer, DetailSkeleton, LoadError, NotFound } from "./components/DetailParts";
import { DetailHeading } from "./components/DetailHeading";
import { Gallery } from "./components/Gallery";
import { ConditionsCard, DocumentsCard, SpecsCard } from "./components/InfoCards";
import { QuestionsCard } from "./components/Questions";
import { RelatedLots } from "./components/Related";
import { FirstTimeCard, VideoCard } from "./components/SidebarCards";
import { titleCase } from "./detail";
import { useDetail, useFollow, useShare, useTrackView } from "./hooks";

/** "DSP866" → "DSP 866" (pestañas de placa). */
const spacedPlate = (plate: string) =>
  plate
    .trim()
    .toUpperCase()
    .replace(/^([A-Z]+)(\d)/, "$1 $2");

/** Detalle de lote v3.1 (/home/lots/<código>). */
export const LotDetailPage = () => {
  const code = useRouteCode();
  const { id, state, retry } = useDetail(code, LandingService.lot);
  useFavoritesSync();
  useDocumentTitle(
    state.status === "ready"
      ? `${titleCase(state.data.name)} | Me lo llevo`
      : state.status === "notfound"
        ? "Lote no disponible | Me lo llevo"
        : "Lote | Me lo llevo",
  );

  return (
    <>
      <Header />
      <main className="bg-bg-light">
        {state.status === "loading" && <DetailSkeleton />}
        {state.status === "notfound" && <NotFound what="lot" code={code} />}
        {state.status === "error" && <LoadError message={state.message} onRetry={retry} />}
        {state.status === "ready" && <LotView key={code} id={id} data={state.data} />}
      </main>
      <Footer />
      <WhatsappFab />
    </>
  );
};

const LotView = ({ id, data }: { id: number; data: LotDetail }) => {
  useTrackView("lot", data.code);
  const follow = useFollow("lot", data.code, id, { liked: data.liked_by_me, likes: data.likes });
  const { share, copied } = useShare(titleCase(data.name));
  const [selected, setSelected] = useState(0);
  const { auction, vehicles } = data;
  const vehicle: LotVehicle | undefined = vehicles[Math.min(selected, vehicles.length - 1)];
  const lotLabel = `Lote #${id}`;

  return (
    <>
      <div className="px-5 pb-14 pt-6 md:px-[104px] md:pt-8">
        <DetailContainer className="flex flex-col gap-6">
          <DetailHeading
            section={{ label: "Lotes", kind: "lot" }}
            current={lotLabel}
            auction={auction}
            partner={data.partner}
            extraChip={<Chip className="bg-black text-white">{lotLabel}</Chip>}
            title={data.name}
            follow={follow}
            views={data.views}
            comments={data.questions_count}
            onShare={share}
            copied={copied}
          />

          {vehicles.length > 0 && <VehicleStrip vehicles={vehicles} selected={selected} onSelect={setSelected} />}

          <Gallery
            key={vehicle?.code ?? "lot"}
            photos={(vehicle?.photos ?? []).map(p => p.url)}
            alt={vehicle ? titleCase(vehicle.title) : titleCase(data.name)}
          />

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
            <div className="flex min-w-0 flex-col gap-6">
              {vehicle && (
                <SpecsCard
                  specs={vehicle.specs}
                  description={vehicle.description}
                  caption={
                    <>
                      Mostrando: <span className="font-semibold text-text-primary">{titleCase(vehicle.title)}</span>
                      {vehicle.plate ? ` · ${spacedPlate(vehicle.plate)}` : ""}
                    </>
                  }
                  aside={
                    vehicles.length > 1 ? (
                      <PlateTabs vehicles={vehicles} selected={selected} onSelect={setSelected} />
                    ) : undefined
                  }
                />
              )}
              <DocumentsCard documents={[...data.documents, ...(vehicle?.documents ?? [])]} />
              <ConditionsCard
                auction={auction}
                basePrice={data.base_price}
                basePriceLabel="Precio base del lote"
                extraRows={
                  vehicle && vehicles.length > 1
                    ? [
                        [
                          `Precio base de ${vehicle.plate ? spacedPlate(vehicle.plate) : "este vehículo"}`,
                          formatPrice(vehicle.base_price),
                        ],
                      ]
                    : []
                }
              />
              <QuestionsCard target="lot" code={data.code} initialComments={data.questions_count} />
            </div>
            <aside className="flex flex-col gap-4 max-lg:order-first lg:sticky lg:top-24" aria-label="Puja">
              <BidPanel
                kind="lot"
                id={id}
                code={data.code}
                auction={auction}
                basePrice={data.base_price}
                title={data.name}
                liked={follow.liked}
                likes={follow.likes}
                views={data.views}
                onToggleLike={follow.toggle}
              />
              <VideoCard />
              <FirstTimeCard />
            </aside>
          </div>
        </DetailContainer>
      </div>
      <RelatedLots auction={auction} items={data.related} total={data.related_total} />
    </>
  );
};

/** "VEHÍCULOS EN ESTE LOTE (4)": selector horizontal; el elegido manda en galería, ficha y documentos. */
const VehicleStrip = ({
  vehicles,
  selected,
  onSelect,
}: {
  vehicles: LotVehicle[];
  selected: number;
  onSelect: (i: number) => void;
}) => {
  const stripRef = useRef<HTMLDivElement>(null);
  useDragScroll(stripRef);
  useEffect(() => scrollChildIntoView(stripRef.current, selected), [selected]);
  return (
    <section
      aria-labelledby="lot-vehicles-title"
      className="rounded-xl border border-border-light bg-surface-light p-5 shadow-card"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="lot-vehicles-title"
            className="flex items-center gap-2 font-display text-[24px] leading-[26px] tracking-[0.3px] text-text-primary"
          >
            <LineIcon name="truck" size={20} className="text-action-primary" />
            Vehículos en este lote ({vehicles.length})
          </h2>
          <p className="mt-1 text-[13px] text-text-tertiary">
            Selecciona un vehículo para ver sus fotos y su ficha técnica. La oferta es por el lote completo.
          </p>
        </div>
        <StepButtons
          label={`Vehículo ${selected + 1} de ${vehicles.length}`}
          selected={selected}
          count={vehicles.length}
          onSelect={onSelect}
        />
      </div>
      <div
        ref={stripRef}
        className="scrollbar-none -mx-1 mt-4 flex gap-3 overflow-x-auto px-1 pb-1 md:cursor-grab md:data-[dragging=true]:cursor-grabbing md:data-[dragging=true]:select-none"
      >
        {vehicles.map((v, i) => (
          <button
            key={v.code}
            type="button"
            onClick={() => onSelect(i)}
            aria-pressed={i === selected}
            className={`flex w-[250px] shrink-0 items-center gap-3 rounded-xl border-2 p-2 text-left transition-colors ${
              i === selected
                ? "border-action-primary bg-surface-light"
                : "border-border-light hover:border-text-tertiary"
            }`}
          >
            <span className="size-14 shrink-0 overflow-hidden rounded-lg bg-surface-light-2">
              {v.photos[0] ? (
                <img alt="" src={v.photos[0].url} loading="lazy" className="size-full object-cover" />
              ) : (
                <span className="flex size-full items-center justify-center text-text-tertiary">
                  <LineIcon name="camera" size={20} />
                </span>
              )}
            </span>
            <span className="flex min-w-0 flex-col gap-1">
              <span className="truncate text-[14px] font-semibold text-text-primary">{titleCase(v.title)}</span>
              <span className="flex items-center gap-2">
                {v.plate && (
                  <span className="rounded border border-[#b89a00] bg-[#ffd400] px-1.5 text-[11px] font-bold tracking-wide text-black">
                    {v.plate.toUpperCase().replace(/\s+/g, "")}
                  </span>
                )}
                {v.specs?.mileage !== undefined && v.specs?.mileage !== null && (
                  <span className="text-caption text-text-tertiary">{formatKm(v.specs.mileage)}</span>
                )}
              </span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};

/** Placas en la cabecera de la ficha técnica: arrastrables con el mouse y con flechas en escritorio. */
const PlateTabs = ({
  vehicles,
  selected,
  onSelect,
}: {
  vehicles: LotVehicle[];
  selected: number;
  onSelect: (i: number) => void;
}) => {
  const tabsRef = useRef<HTMLDivElement>(null);
  useDragScroll(tabsRef);
  useEffect(() => scrollChildIntoView(tabsRef.current, selected), [selected]);
  return (
    <div className="flex max-w-full items-center gap-2">
      <StepButton dir="prev" disabled={selected === 0} onClick={() => onSelect(selected - 1)} />
      <div
        ref={tabsRef}
        className="scrollbar-none flex min-w-0 overflow-x-auto rounded-lg border border-border-light md:cursor-grab md:data-[dragging=true]:cursor-grabbing md:data-[dragging=true]:select-none"
        role="tablist"
        aria-label="Vehículos del lote"
      >
        {vehicles.map((v, i) => (
          <button
            key={v.code}
            type="button"
            role="tab"
            aria-selected={i === selected}
            onClick={() => onSelect(i)}
            className={`shrink-0 border-l border-border-light px-3 py-1.5 text-[13px] font-semibold whitespace-nowrap first:border-l-0 transition-colors ${
              i === selected ? "bg-text-primary text-white" : "text-text-secondary hover:bg-surface-light-2"
            }`}
          >
            {v.plate ? spacedPlate(v.plate) : `Vehículo ${i + 1}`}
          </button>
        ))}
      </div>
      <StepButton dir="next" disabled={selected === vehicles.length - 1} onClick={() => onSelect(selected + 1)} />
    </div>
  );
};

/** "‹ Vehículo 2 de 4 ›": las flechas solo en escritorio; en móvil se desliza con el dedo. */
const StepButtons = ({
  label,
  selected,
  count,
  onSelect,
}: {
  label: string;
  selected: number;
  count: number;
  onSelect: (i: number) => void;
}) => (
  <div className="flex items-center gap-2">
    <StepButton dir="prev" disabled={selected === 0} onClick={() => onSelect(selected - 1)} />
    <p className="text-[13px] font-semibold text-text-secondary tabular-nums" aria-live="polite">
      {label}
    </p>
    <StepButton dir="next" disabled={selected >= count - 1} onClick={() => onSelect(selected + 1)} />
  </div>
);

const StepButton = ({ dir, disabled, onClick }: { dir: "prev" | "next"; disabled: boolean; onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-label={dir === "prev" ? "Vehículo anterior" : "Vehículo siguiente"}
    className="hidden size-8 shrink-0 items-center justify-center rounded-full border border-border-light text-text-primary transition-colors hover:bg-surface-light-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-primary disabled:cursor-not-allowed disabled:opacity-40 md:flex"
  >
    <LineIcon name={dir === "prev" ? "caretLeft" : "caretRight"} size={16} />
  </button>
);
