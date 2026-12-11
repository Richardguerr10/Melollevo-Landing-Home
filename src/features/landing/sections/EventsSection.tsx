import carChip from "@/assets/icons/icon-car-chip.svg";
import clockTeal from "@/assets/icons/icon-clock-teal.svg";
import divider from "@/assets/icons/divider-vertical.svg";
import packageIcon from "@/assets/icons/icon-package.svg";
import { Button } from "@/components/ui/Button";
import { useNow } from "@/hooks/useNow";
import { compactCountdown, countdownParts } from "@/lib/dates";
import { formatMillions } from "@/lib/format";

import { PartnerLogo } from "@/components/ui/PartnerLogo";
import { Reveal, TitleAccent } from "@/components/ui/Reveal";

import { categoryBandClass } from "../components/categoryColors";
import { useEventPreview } from "../hooks/useEventPreview";
import { countdownTarget, itemsLabel, type LandingEvent } from "../model";

/** "Todos nuestros eventos" (107:3563 + tarjetas 110:3984 / 110:3985). */
export const EventsSection = ({
  events,
  loading,
  onViewEvent,
}: {
  events: LandingEvent[];
  loading: boolean;
  onViewEvent: (event: LandingEvent) => void;
}) => (
  <section id="eventos" className="scroll-mt-20 bg-bg-light px-5 pb-20 md:px-[104px]">
    <div className="mx-auto max-w-[1232px]">
      <Reveal className="flex flex-col gap-1.5 border-t border-[#bdbdbd] pt-[22px]">
        <h2 className="font-display text-[32px] leading-[34px] tracking-[0.3px] text-black">Todos nuestros eventos</h2>
        <TitleAccent />
        <p className="text-base text-text-tertiary">Revisa todos nuestros eventos en vivo y programados</p>
      </Reveal>
      <div className="mt-[25px] grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {loading
          ? Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="h-[495px] animate-pulse rounded-xl border border-border-light bg-surface-light" />
            ))
          : events.map((event, i) => (
              // Entran escalonadas por fila (3 por fila en escritorio).
              <Reveal key={event.key} variant="scale" delay={(i % 3) * 110} className="flex [&>*]:flex-1">
                <EventCard event={event} onViewEvent={onViewEvent} />
              </Reveal>
            ))}
      </div>
      {!loading && events.length === 0 && (
        <p className="mt-6 rounded-xl border border-dashed border-border-light bg-surface-light p-8 text-center text-text-secondary">
          No hay eventos en vivo ni programados en este momento.
        </p>
      )}
    </div>
  </section>
);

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

      {/* Estado y cuenta regresiva */}
      {/* Franja entre la cabecera y el cuerpo: color de la categoría del evento */}
      <div
        className={`flex h-[42px] items-center justify-center gap-2 text-sm leading-[18px] text-white ${categoryBandClass(event)}`}
        title={event.categoryName ?? undefined}
      >
        {/* Reloj en blanco sobre el color de la categoría */}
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
              <span className="font-medium text-text-secondary">Evento</span>{" "}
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
          Ver todos los {itemsLabel(event, 2)}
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
