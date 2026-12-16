import { type CSSProperties, useRef, useState } from "react";

import bellIcon from "@/assets/icons/icon-bell-light.svg";
import calendarIcon from "@/assets/icons/icon-calendar-light.svg";
import carIcon from "@/assets/icons/icon-car-light.svg";
import flagIcon from "@/assets/icons/icon-flag-light.svg";
import mapPinIcon from "@/assets/icons/icon-map-pin-light.svg";
import { Button, ButtonLink } from "@/shared/ui/Button";
import { CarouselArrow, CarouselDots } from "@/shared/ui/Carousel";
import { useNow } from "@/shared/hooks/useNow";
import { countdownParts, formatEventDate, pad2 } from "@/shared/lib/dates";
import { formatPrice } from "@/shared/lib/format";
import { routes, whatsappUrl } from "@/shared/lib/links";

import { PartnerLogo } from "@/shared/ui/PartnerLogo";

import { useEventPreview } from "../hooks/useEventPreview";
import { countdownTarget, itemsLabel, type LandingEvent } from "../model";

/** Franja del evento destacado (Banner Subastas 276:14547), con un carrusel por evento activo. */
export const EventStrip = ({
  events,
  loading,
  onViewEvent,
}: {
  events: LandingEvent[];
  loading: boolean;
  onViewEvent: (event: LandingEvent) => void;
}) => {
  const [index, setIndex] = useState(0);
  // Sentido del último cambio: la diapositiva entra desde ese lado.
  const [direction, setDirection] = useState<"next" | "prev">("next");
  const touchX = useRef<number | null>(null);
  const count = events.length;

  // Si la lista cambia (un evento cierra) y el índice queda fuera, vuelve al primero.
  const current = index < count ? index : 0;
  const go = (i: number, dir: "next" | "prev" = i < current ? "prev" : "next") => {
    setDirection(dir);
    setIndex((i + count) % count);
  };
  const next = () => go(current + 1, "next");
  const prev = () => go(current - 1, "prev");
  const event = events[current];

  return (
    <section aria-label="Evento destacado" className="bg-surface-dark-1 px-5 pb-5 pt-[26px] md:px-9">
      <div className="mx-auto flex max-w-[1368px] items-center justify-center gap-4 lg:gap-9">
        {count > 1 && (
          <CarouselArrow
            direction="prev"
            label="Evento anterior"
            onClick={prev}
            className="hidden md:flex"
          />
        )}
        <div
          className="min-h-[152px] w-full max-w-[1232px] overflow-hidden"
          // En celular se cambia de evento deslizando.
          onTouchStart={e => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={e => {
            if (touchX.current == null || count < 2) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            touchX.current = null;
            if (Math.abs(dx) > 50) (dx < 0 ? next : prev)();
          }}
        >
          {loading ? (
            <div className="h-[152px] animate-pulse rounded-xl bg-surface-dark-2" />
          ) : event ? (
            <EventSlide key={event.key} event={event} direction={direction} onViewEvent={onViewEvent} />
          ) : (
            <NoEvents />
          )}
        </div>
        {count > 1 && (
          <CarouselArrow
            direction="next"
            label="Evento siguiente"
            onClick={next}
            className="hidden md:flex"
          />
        )}
      </div>
      <div className="mt-2.5 flex justify-center gap-4">
        {count > 1 && (
          <>
            <CarouselArrow
              direction="prev"
              label="Evento anterior"
              onClick={prev}
              className="md:hidden"
            />
            <div className="flex items-center">
              <CarouselDots count={count} active={current} onSelect={go} label="Evento" />
            </div>
            <CarouselArrow
              direction="next"
              label="Evento siguiente"
              onClick={next}
              className="md:hidden"
            />
          </>
        )}
      </div>
    </section>
  );
};

const NoEvents = () => (
  <div className="flex min-h-[152px] flex-col items-center justify-center gap-4 text-center md:flex-row md:justify-between md:text-left">
    <div>
      <p className="font-display text-[32px] leading-8 text-text-on-dark">No hay eventos activos en este momento</p>
      <p className="text-sm text-text-on-dark-muted">Regístrate y te avisamos cuando abra el próximo.</p>
    </div>
    <div className="flex flex-col items-center gap-3">
      <ButtonLink variant="primary" href={routes.register} className="w-[292px]">
        Crear mi cuenta
      </ButtonLink>
      <NotifyLink message="Hola, quiero que me avisen cuando abra el próximo evento de Me lo llevo." />
    </div>
  </div>
);

const NotifyLink = ({ message, label = "Avísame por WhatsApp cuando abra" }: { message: string; label?: string }) => (
  <a
    href={whatsappUrl(message)}
    target="_blank"
    rel="noopener noreferrer"
    className="flex items-center justify-center gap-2 text-label-m text-text-on-dark underline"
  >
    <img alt="" src={bellIcon} className="size-[18px]" />
    {label}
  </a>
);

/** Retraso escalonado de cada bloque de la diapositiva. */
const step = (i: number) => ({ "--i": i }) as CSSProperties;

const EventSlide = ({
  event,
  direction,
  onViewEvent,
}: {
  event: LandingEvent;
  direction: "next" | "prev";
  onViewEvent: (e: LandingEvent) => void;
}) => {
  const now = useNow();
  const preview = useEventPreview(event);
  const partner = preview?.partner ?? event.partner;
  const parts = countdownParts(countdownTarget(event), now);
  const thumbs = preview?.images.slice(0, 4) ?? [];
  const extra = Math.max(event.itemsCount - Math.min(preview?.coveredItems ?? 0, thumbs.length), 0);

  return (
    <div
      className={`flex flex-col gap-6 lg:flex-row lg:items-center lg:gap-[55px] ${
        direction === "next" ? "strip-in-next" : "strip-in-prev"
      }`}
    >
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:gap-[55px]">
        {/* Título, estado, aliado y fotos */}
        <div className="flex w-full flex-col gap-[11px] md:w-[397px]">
          <div className="strip-item flex items-center justify-between gap-4" style={step(0)}>
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="truncate font-display text-[32px] leading-8 text-text-on-dark">{event.name}</h2>
              <div className="flex items-center gap-3">
                <span
                  className={`rounded-[5px] px-2 py-1 text-xs font-medium leading-[18px] text-white ${
                    event.isLive ? "bg-action-primary" : "bg-status-scheduled"
                  }`}
                >
                  {event.isLive ? "Abierta" : "Programada"}
                </span>
                <p className="text-sm text-text-on-dark-muted">
                  Subasta <span className="font-semibold">#{event.id}</span>
                </p>
              </div>
            </div>
            {partner && (
              <div className="flex w-[123px] shrink-0 flex-col items-center gap-1 md:w-[105px]">
                <p className="text-caption text-text-on-dark-muted">En alianza con</p>
                <PartnerLogo partner={partner} className="h-8 w-[123px]" />
              </div>
            )}
          </div>
          <div className="grid grid-cols-4 gap-[7.352px]">
            {/* Solo las fotos que hay (sin cuadros vacíos); mientras carga, 4 marcadores. */}
            {(preview ? thumbs : Array.from({ length: 4 }, () => undefined)).map((src, i, all) => {
              const isLast = i === all.length - 1 && !!preview && extra > 0;
              return (
                <div
                  key={`${i}-${src ?? ""}`}
                  style={step(1 + i)}
                  className={`strip-item group/thumb relative aspect-[93.7/62.5] overflow-hidden rounded-[7.352px] bg-surface-dark-2 ${preview ? "" : "animate-pulse"}`}
                >
                  {src && (
                    <img
                      alt=""
                      src={src}
                      loading="lazy"
                      className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover/thumb:scale-110"
                    />
                  )}
                  {isLast && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-[18.38px] font-semibold text-text-on-dark">
                      +{extra}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Cuenta regresiva e información */}
        <div className="strip-item flex w-full flex-col gap-3 md:w-[433px]" style={step(3)}>
          <div className="flex flex-col gap-2">
            <p className="text-overline text-text-on-dark-muted">{event.isLive ? "Cierra en:" : "Abre en:"}</p>
            <div className="grid grid-cols-4 gap-2" role="timer" aria-live="off">
              {(
                [
                  [parts.days, parts.days === 1 ? "día" : "días"],
                  [parts.hours, parts.hours === 1 ? "hora" : "horas"],
                  [parts.minutes, "min"],
                  [parts.seconds, "seg"],
                ] as const
              ).map(([value, label]) => (
                // Las claves son fijas por posición: el singular/plural no remonta la casilla.
                <div key={label.slice(0, 3)} className="flex flex-col items-center rounded-lg bg-[#d9001266] py-2.5">
                  <span className="overflow-hidden text-[28px] font-bold leading-8 text-text-on-dark tabular-nums">
                    {/* La clave cambia con el valor: cada número nuevo entra con un pequeño salto. */}
                    <span key={value} className="digit-tick">
                      {pad2(value)}
                    </span>
                  </span>
                  <span className="text-caption text-white">{label}</span>
                </div>
              ))}
            </div>
          </div>
          <dl className="grid grid-cols-1 gap-3 text-label-s text-text-on-dark sm:grid-cols-2 sm:gap-x-4">
            <InfoItem
              icon={calendarIcon}
              label="Apertura"
              value={`${event.isLive ? "Abrió" : "Abre"}: ${formatEventDate(event.startAt)}`}
            />
            <InfoItem icon={flagIcon} label="Cierra" value={`Cierra: ${formatEventDate(event.endAt)}`} />
            <InfoItem icon={mapPinIcon} label="Alcance" value="Nacional" />
            <InfoItem
              icon={carIcon}
              label="Precios"
              value={
                preview?.restricted
                  ? "Evento privado"
                  : preview?.minPrice
                    ? `Base desde ${formatPrice(preview.minPrice)}`
                    : `${event.itemsCount} ${itemsLabel(event)}`
              }
            />
          </dl>
        </div>
      </div>

      {/* Acciones */}
      <div className="strip-item flex w-full flex-col items-center gap-3 lg:w-[292px]" style={step(5)}>
        <Button
          variant="primary"
          className="w-full transition-transform duration-200 active:scale-[0.97] motion-safe:hover:-translate-y-0.5"
          onClick={() => onViewEvent(event)}
        >
          Ir a pujar
        </Button>
        <NotifyLink
          label={event.isLive ? "Avísame por WhatsApp cuando cierre" : "Avísame por WhatsApp cuando abra"}
          message={`Hola, quiero que me avisen por WhatsApp cuando ${event.isLive ? "cierre" : "abra"} la subasta #${event.id} (${event.name}) de Me lo llevo.`}
        />
      </div>
    </div>
  );
};

const InfoItem = ({ icon, label, value }: { icon: string; label: string; value: string }) => (
  <div className="flex min-w-0 items-center gap-2">
    <img alt="" src={icon} className="size-[18px] shrink-0" />
    <dt className="sr-only">{label}</dt>
    <dd className="truncate">{value}</dd>
  </div>
);
