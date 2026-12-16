import { categoryColor, LOTS_CATEGORY } from "@/shared/lib/categoryColors";
import { useMemo, useState } from "react";

import carChip from "@/assets/icons/icon-car-chip.svg";
import clockTeal from "@/assets/icons/icon-clock-teal.svg";
import divider from "@/assets/icons/divider-vertical.svg";
import packageIcon from "@/assets/icons/icon-package.svg";
import { Button } from "@/shared/ui/Button";
import { FilterDropdown, FilterPill } from "@/shared/ui/FilterDropdown";
import { PartnerLogo } from "@/shared/ui/PartnerLogo";
import { Reveal } from "@/shared/ui/Reveal";
import { useNow } from "@/shared/hooks/useNow";
import { compactCountdown, countdownParts } from "@/shared/lib/dates";
import { formatMillions } from "@/shared/lib/format";

import { type EventPreview, useEventPreview, useEventPreviews } from "../hooks/useEventPreview";
import { countdownTarget, itemsLabel, type LandingEvent } from "../model";

type Sort = "recent" | "closing" | "price-asc" | "price-desc" | null;

/** "Tipo de subasta" de un evento: su categoría; los lotes sin categoría van como "Lotes". */
const eventType = (e: LandingEvent) => e.categoryName ?? (e.kind === "lots" ? "Lotes" : "Vehículos");

const time = (d: Date | null, fallback: number) => d?.getTime() ?? fallback;

const sortBy = (events: LandingEvent[], sort: Sort, previews: ReadonlyMap<string, EventPreview>) => {
  if (!sort) return events; // orden por defecto: en vivo primero (sortEvents)
  const price = (e: LandingEvent) => previews.get(e.key)?.minPrice ?? null;
  return [...events].sort((a, b) => {
    if (sort === "recent") return time(b.startAt, -Infinity) - time(a.startAt, -Infinity);
    if (sort === "closing") {
      if (a.isLive !== b.isLive) return a.isLive ? -1 : 1;
      return time(a.endAt, Infinity) - time(b.endAt, Infinity);
    }
    // Precio base: los que no tienen precio (privados o cargando) van al final.
    const pa = price(a);
    const pb = price(b);
    if (pa == null || pb == null) return pa == null ? (pb == null ? 0 : 1) : -1;
    return sort === "price-asc" ? pa - pb : pb - pa;
  });
};

/** "Todas nuestras subastas" (498:59430): orden, filtro por tipo y tarjetas por evento. */
export const EventsSection = ({
  events,
  loading,
  onViewEvent,
}: {
  events: LandingEvent[];
  loading: boolean;
  onViewEvent: (event: LandingEvent) => void;
}) => {
  const [sort, setSort] = useState<Sort>(null);
  const [type, setType] = useState<string | undefined>();
  const previews = useEventPreviews(events);

  const typeOptions = useMemo(
    () => [...new Set(events.map(eventType))].map(t => ({ value: t, label: t })),
    [events],
  );
  const shown = useMemo(
    () => sortBy(type ? events.filter(e => eventType(e) === type) : events, sort, previews),
    [events, type, sort, previews],
  );
  const toggle = (value: Sort) => setSort(current => (current === value ? null : value));
  const priceSort = sort === "price-asc" || sort === "price-desc" ? sort : undefined;

  return (
    <section id="all-auctions" className="scroll-mt-20 bg-bg-light px-5 pb-10 md:px-[104px]">
      <div className="mx-auto max-w-[1232px]">
        <Reveal className="flex flex-col gap-1.5 border-t border-[#bdbdbd] pt-[22px]">
          <h2 className="font-display text-[32px] leading-[34px] tracking-[0.3px] text-black">Todas nuestras subastas</h2>
          <p className="text-base text-text-tertiary">Revisa todas nuestras subastas en vivo y programadas</p>
        </Reveal>

        <div className="mt-[26px] flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 scrollbar-none md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0">
              <FilterPill label="Más recientes" active={sort === "recent"} onToggle={() => toggle("recent")} />
              <FilterPill label="Próximos a cerrar" active={sort === "closing"} onToggle={() => toggle("closing")} />
              <FilterDropdown
                label="Precio base"
                value={priceSort}
                allLabel="Sin ordenar por precio"
                options={[
                  { value: "price-asc", label: "Precio base: menor a mayor" },
                  { value: "price-desc", label: "Precio base: mayor a menor" },
                ]}
                onChange={v => setSort((v as Sort) ?? null)}
              />
              <FilterDropdown
                label="Tipo de subasta"
                value={type}
                allLabel="Todos los tipos"
                options={typeOptions}
                onChange={setType}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setSort(null);
                setType(undefined);
              }}
              disabled={!sort && !type}
              className="text-label-s text-text-secondary underline hover:text-text-primary disabled:cursor-default disabled:hover:text-text-secondary"
            >
              Limpiar filtros
            </button>
          </div>
          <p className="px-3.5 text-xs leading-5 text-text-secondary" aria-live="polite">
            {loading
              ? "Buscando subastas…"
              : `Mostrando ${shown.length} de ${events.length} ${events.length === 1 ? "subasta" : "subastas"}`}
          </p>
        </div>

        <div className="mt-[22px] grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 xl:gap-[18px]">
          {loading
            ? Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="h-[495px] animate-pulse rounded-xl border border-border-light bg-surface-light" />
              ))
            : shown.map((event, i) => (
                // Entran escalonadas por fila (3 por fila en escritorio).
                <Reveal key={event.key} variant="scale" delay={(i % 3) * 110} className="flex [&>*]:flex-1">
                  <EventCard event={event} onViewEvent={onViewEvent} />
                </Reveal>
              ))}
        </div>
        {!loading && shown.length === 0 && (
          <p className="mt-6 rounded-xl border border-dashed border-border-light bg-surface-light p-8 text-center text-text-secondary">
            {events.length === 0
              ? "No hay subastas en vivo ni programadas en este momento."
              : "No hay subastas de este tipo en este momento."}
          </p>
        )}
      </div>
    </section>
  );
};

const EventCard = ({ event, onViewEvent }: { event: LandingEvent; onViewEvent: (e: LandingEvent) => void }) => {
  const now = useNow();
  const preview = useEventPreview(event);
  const p = countdownParts(countdownTarget(event), now);
  const images = preview?.images ?? [];
  // Empresa de la BD (resumen del evento); mientras carga o en lotes, la del nombre.
  const partner = preview?.partner ?? event.partner;
  // "+N": los vehículos/lotes del evento que no salen en las fotos.
  const extra = Math.max(event.itemsCount - (preview?.coveredItems ?? 0), 0);

  return (
    <article className="group/event relative flex flex-col overflow-hidden rounded-[12.03px] border border-border-light bg-surface-light shadow-card transition duration-300 ease-out hover:shadow-[0_16px_36px_rgba(0,0,0,0.14)] motion-safe:hover:-translate-y-1.5">
      {/* Cabecera oscura con el aliado */}
      <div className="flex h-[153px] flex-col items-center justify-center gap-[17px] bg-surface-dark-1 px-6 text-center">
        {partner ? (
          <>
            <p className="font-display text-2xl leading-5 text-white">En alianza con:</p>
            <PartnerLogo partner={partner} className="h-[38px] w-40" />
          </>
        ) : (
          <>
            <p className="font-display text-2xl leading-5 text-white">
              {event.kind === "lots" ? "Subasta por lotes" : "Subasta"}
            </p>
            <p className="line-clamp-2 font-display text-[28px] leading-7 text-info-teal">{event.name}</p>
          </>
        )}
      </div>

      {/* Franja "Abre en" / "Cierra en" con el color de la categoría del evento (como el front principal) */}
      <div
        className={`flex h-[42px] items-center justify-center gap-2 text-sm leading-[18px] text-white ${
          categoryColor(event.kind === "lots" ? LOTS_CATEGORY : event.categoryId).solid
        }`}
      >
        <img alt="" src={clockTeal} className="size-4 brightness-0 invert" />
        <p className="font-medium">
          {event.isLive ? "Cierra en: " : "Abre en: "}
          <span className="font-bold tabular-nums">{compactCountdown(p)}</span>
        </p>
      </div>

      <div className="flex flex-1 flex-col gap-4 px-3 pb-[19px] pt-2.5">
        <div className="flex flex-col gap-[7px]">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 rounded-[20px] bg-surface-dark-2 px-2 py-1 text-xs font-medium leading-[18px] text-white">
              <img alt="" src={event.kind === "lots" ? packageIcon : carChip} className="size-3.5" />
              {event.kind === "lots" ? "Lotes" : "Vehículos"}
            </span>
            <p className="text-sm leading-[18px]">
              <span className="font-medium text-text-secondary">Subasta</span>{" "}
              <span className="font-semibold text-text-primary">#{event.id}</span>
            </p>
          </div>

          {/* Collage: se adapta a las fotos que haya (1 grande + hasta 4), sin cuadros vacíos */}
          <Collage images={images} extra={extra} loading={!preview} />
        </div>

        <div className="flex h-[42px] items-center justify-between rounded-[5px] bg-bg-light px-4 py-[3px] sm:px-8">
          <Stat value={String(event.itemsCount)} label={capitalize(itemsLabel(event))} />
          <img alt="" src={divider} className="h-[30px] w-px" />
          <Stat
            value={preview?.restricted ? "Privado" : preview?.minPrice ? formatMillions(preview.minPrice) : "—"}
            label="Desde"
          />
          <img alt="" src={divider} className="h-[30px] w-px" />
          <Stat value="Virtual" label="Ubicación" />
        </div>

        <Button variant="tertiary" className="mt-auto w-full" onClick={() => onViewEvent(event)}>
          {event.kind === "lots" ? "Ver lotes de la subasta" : "Ver todos los vehículos"}
        </Button>
      </div>
    </article>
  );
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * 0 fotos: un solo cuadro neutro. 1: la foto a todo el ancho. 2: mitades.
 * 3-5: una grande y las demás a la derecha (2 → columna, 3 → la última ocupa la fila, 4 → 2×2).
 * El "+N" va sobre la última foto visible.
 */
const Collage = ({ images, extra, loading }: { images: string[]; extra: number; loading: boolean }) => {
  const shown = images.slice(0, 5);
  const overlay = (i: number) => (i === shown.length - 1 && extra > 0 ? `+${extra}` : undefined);

  if (shown.length <= 1) {
    return (
      <div className="h-[125px]">
        <Thumb
          src={shown[0]}
          overlay={overlay(0)}
          className={`size-full rounded-[7.431px] ${loading ? "animate-pulse" : ""}`}
        />
      </div>
    );
  }
  if (shown.length === 2) {
    return (
      <div className="grid h-[125px] grid-cols-2 gap-1.5">
        {shown.map((src, i) => (
          <Thumb key={`${i}-${src}`} src={src} overlay={overlay(i)} className="rounded-[7.431px]" />
        ))}
      </div>
    );
  }
  const rest = shown.slice(1);
  return (
    <div className="grid h-[125px] grid-cols-2 gap-1.5">
      <Thumb src={shown[0]} className="rounded-[7.431px]" />
      <div className={`grid gap-1.5 ${rest.length === 2 ? "grid-rows-2" : "grid-cols-2 grid-rows-2"}`}>
        {rest.map((src, i) => (
          <Thumb
            key={`${i}-${src}`}
            src={src}
            overlay={overlay(i + 1)}
            className={`rounded-[6.98px] ${rest.length === 3 && i === 2 ? "col-span-2" : ""}`}
          />
        ))}
      </div>
    </div>
  );
};

const Thumb = ({ src, className, overlay }: { src?: string; className: string; overlay?: string }) => (
  <div className={`relative overflow-hidden bg-surface-light-2 ${className}`}>
    {src && <img alt="" src={src} loading="lazy" className="absolute inset-0 size-full object-cover" />}
    {overlay && (
      <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-[17.27px] font-semibold text-text-on-dark">
        {overlay}
      </div>
    )}
  </div>
);

const Stat = ({ value, label }: { value: string; label: string }) => (
  <div className="flex min-w-[55px] flex-col items-center text-center leading-[18px]">
    <p className="text-sm font-bold text-text-primary">{value}</p>
    <p className="text-xs text-text-tertiary">{label}</p>
  </div>
);
