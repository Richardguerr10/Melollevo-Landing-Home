import type { ReactNode } from "react";

import { rememberRedirect, routes, whatsappUrl } from "@/shared/lib/links";
import type { BidKind, BidResult } from "./types";
import type { AuctionInfo } from "@/shared/api/types/landing";

import { CountdownHeader } from "./CountdownHeader";
import { calendarStamp, formatCop, formatCopTight, formatShortDate } from "./format";
import { ArrowRightIcon, CheckIcon, EyeIcon, HeartIcon, InfoIcon, TrophyIcon, WhatsappIcon } from "./icons";
import { LiveBidding } from "./LiveBidding";
import { Prerequisites } from "./Prerequisites";
import { ToastStack } from "./Toasts";
import { useToasts } from "./useToasts";
import { type BiddingModel, useBidding } from "./useBidding";

export interface BidPanelProps {
  kind: BidKind;
  /** vehicle_id o lot_id interno. */
  id: number;
  code: string;
  auction: AuctionInfo;
  basePrice: number;
  title: string;
  liked: boolean;
  likes: number;
  views: number;
  onToggleLike: () => void;
}

/** Valor por defecto de la garantía de seriedad (Figma) si el API no lo envía. */
const DEFAULT_GUARANTEE = 3_000_000;

const here = () => `${window.location.pathname}${window.location.search}${window.location.hash}`;

/* ------------------------------------------------------------------ */
/* Piezas                                                              */
/* ------------------------------------------------------------------ */

const PriceBlock = ({ label, value }: { label: string; value: number }) => (
  <div>
    <p className="text-label-s text-text-secondary">{label}</p>
    <p className="mt-1 font-display text-[44px] leading-[46px] tracking-[0.4px] tabular-nums text-text-primary">
      {formatCopTight(value)}
    </p>
  </div>
);

const InfoRows = ({ auction }: { auction: AuctionInfo }) => (
  <dl className="flex flex-col divide-y divide-border-light border-y border-border-light text-label-s">
    {auction.has_guarantee && (
      <div className="flex items-center justify-between gap-3 py-3">
        <dt className="flex items-center gap-1.5 text-text-secondary">
          <InfoIcon size={16} />
          Garantía de seriedad
        </dt>
        <dd className="font-semibold text-text-primary">{formatCop(auction.guarantee_amount || DEFAULT_GUARANTEE)}</dd>
      </div>
    )}
    <div className="flex items-center justify-between gap-3 py-3">
      <dt className="text-text-secondary">Medios de pago</dt>
      <dd className="text-right font-semibold text-text-primary">PSE / Consignación bancaria</dd>
    </div>
  </dl>
);

const AnonymousActions = () => {
  const remember = () => rememberRedirect(here());
  return (
    <div className="flex flex-col items-center gap-3">
      <a
        href={routes.register}
        onClick={remember}
        className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-lg bg-action-primary px-6 py-4 text-label-m text-surface-light hover:bg-action-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-primary"
      >
        Regístrate para participar
        <ArrowRightIcon size={18} />
      </a>
      <p className="text-label-s text-text-secondary">
        ¿Ya tienes cuenta?{" "}
        <a
          href={routes.login}
          onClick={remember}
          className="inline-flex min-h-11 items-center font-semibold text-text-primary underline underline-offset-2"
        >
          Ingresar
        </a>
      </p>
    </div>
  );
};

const googleCalendarUrl = (title: string, auction: AuctionInfo, start: Date | null, end: Date | null) => {
  if (!start) return null;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Subasta #${auction.id}: ${title}`,
    dates: `${calendarStamp(start)}/${calendarStamp(end ?? new Date(start.getTime() + 3_600_000))}`,
    details: `Subasta "${auction.name}" en Me lo llevo. ${window.location.href}`,
    ctz: "America/Bogota",
  });
  return `https://calendar.google.com/calendar/render?${params}`;
};

const ReadyBody = ({ model, title, auction }: { model: BiddingModel; title: string; auction: AuctionInfo }) => {
  const calendar = googleCalendarUrl(title, auction, model.startsAt, model.endsAt);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-3 rounded-xl bg-[#e6f6ea] px-4 py-3 text-[#14532d]" role="status">
        <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-[#1f9d4c] text-surface-light">
          <CheckIcon size={14} />
        </span>
        <div>
          <p className="text-label-m">Ya estás inscrito.</p>
          <p className="text-label-s">Podrás pujar cuando abra la subasta: {formatShortDate(model.startsAt)}</p>
        </div>
      </div>
      {calendar && (
        <a
          href={calendar}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border-[1.5px] border-text-primary px-5 text-label-m text-text-primary hover:bg-text-primary hover:text-surface-light focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Agregar a mi calendario
          <span className="sr-only"> (Google Calendar, se abre en una pestaña nueva)</span>
        </a>
      )}
    </div>
  );
};

const RESULT_COPY: Record<BidResult, { title: string; body: string; tone: "win" | "neutral" | "lose" }> = {
  won: {
    title: "¡Ganaste esta subasta!",
    body: "Continúa con el pago y la entrega en tu cuenta de Me lo llevo.",
    tone: "win",
  },
  leading: {
    title: "Hiciste la oferta más alta",
    body: "Estamos confirmando la adjudicación. Te notificaremos el resultado y los siguientes pasos.",
    tone: "win",
  },
  lost: {
    title: "Esta vez no ganaste",
    body: "Otro participante hizo una oferta mayor. Hay más subastas esperándote.",
    tone: "lose",
  },
  dissolved: {
    title: "Subasta de lotes finalizada",
    body: "Este lote se cerró sin ofertas.",
    tone: "neutral",
  },
  none: {
    title: "Subasta finalizada",
    body: "Esta subasta ya cerró.",
    tone: "neutral",
  },
};

const ResultBody = ({ model, kind, id, basePrice }: { model: BiddingModel; kind: BidKind; id: number; basePrice: number }) => {
  const copy = RESULT_COPY[model.result];
  const nextSteps = model.result === "won" || model.result === "leading";
  const finalPrice = model.live?.currentPrice || basePrice;
  const toneClass =
    copy.tone === "win"
      ? "bg-[#e6f6ea] text-[#14532d]"
      : copy.tone === "lose"
        ? "bg-[#fdecee] text-[#7a0009]"
        : "bg-surface-light-2 text-text-secondary";
  return (
    <div className="flex flex-col gap-4">
      <PriceBlock label={model.live && model.live.bidCount > 0 ? "Oferta final" : "Precio base"} value={finalPrice} />
      {model.live && (
        <p className="-mt-2 text-caption text-text-tertiary">
          {model.live.bidCount} {model.live.bidCount === 1 ? "puja" : "pujas"} · {model.live.participantCount}{" "}
          {model.live.participantCount === 1 ? "participante" : "participantes"}
        </p>
      )}
      <div className={`flex items-start gap-3 rounded-xl px-4 py-3 ${toneClass}`} role="status">
        {copy.tone === "win" && <TrophyIcon size={20} className="mt-0.5 shrink-0" />}
        <div>
          <p className="text-label-m">{copy.title}</p>
          <p className="text-label-s">{copy.body}</p>
        </div>
      </div>
      {nextSteps && (
        <a
          href={kind === "vehicle" ? routes.vehicleDetail(id) : routes.lotDetail(id)}
          className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-lg bg-action-primary px-6 py-4 text-label-m text-surface-light hover:bg-action-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-primary"
        >
          Ver próximos pasos
          <ArrowRightIcon size={18} />
        </a>
      )}
    </div>
  );
};

const Skeleton = () => (
  <div className="flex animate-pulse flex-col gap-4 motion-reduce:animate-none" aria-busy="true" aria-label="Cargando">
    <div className="h-4 w-24 rounded bg-surface-light-2" />
    <div className="h-11 w-48 rounded bg-surface-light-2" />
    <div className="h-24 rounded bg-surface-light-2" />
    <div className="h-13 rounded-lg bg-surface-light-2" />
  </div>
);

const Section = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`border-t border-border-light px-5 py-5 ${className}`}>{children}</div>
);

/* ------------------------------------------------------------------ */
/* Panel                                                               */
/* ------------------------------------------------------------------ */

export const BidPanel = ({
  kind,
  id,
  code,
  auction,
  basePrice,
  title,
  liked,
  likes,
  views,
  onToggleLike,
}: BidPanelProps) => {
  const model = useBidding({ kind, id, auction, basePrice });
  const { toasts, push: notify, dismiss } = useToasts();

  const kindLabel = kind === "vehicle" ? "vehículo" : "lote";
  const priceLabel = kind === "vehicle" ? "Precio base" : "Precio base del lote";
  const guarantee = auction.guarantee_amount || DEFAULT_GUARANTEE;
  const { session, phase } = model;
  const finished = phase === "finished";
  const live = phase === "live" || phase === "closing";

  const whatsappMessage =
    `Hola, quiero que me avisen por WhatsApp cuando abra la subasta #${auction.id} (${auction.name}) ` +
    `del ${kindLabel} ${title} (código ${code}) y unos minutos antes de que cierre.`;

  let body: ReactNode;
  if (session === "loading" || (session === "user" && !model.requirementsLoaded)) {
    body = <Skeleton />;
  } else if (session === "anonymous") {
    body = (
      <div className="flex flex-col gap-5">
        <PriceBlock label={priceLabel} value={basePrice} />
        <InfoRows auction={auction} />
        {finished ? (
          <p className="rounded-xl bg-surface-light-2 px-4 py-3 text-label-s text-text-secondary">Esta subasta ya cerró.</p>
        ) : (
          <AnonymousActions />
        )}
      </div>
    );
  } else if (finished) {
    body = <ResultBody model={model} kind={kind} id={id} basePrice={basePrice} />;
  } else if (!model.ready) {
    body = (
      <div className="flex flex-col gap-5">
        {live && model.live ? (
          <PriceBlock label="Precio actual" value={model.currentPrice} />
        ) : (
          <PriceBlock label={priceLabel} value={basePrice} />
        )}
        <InfoRows auction={auction} />
        <Prerequisites model={model} kindLabel={kindLabel} guaranteeAmount={guarantee} notify={notify} />
      </div>
    );
  } else if (live) {
    body = <LiveBidding model={model} title={title} notify={notify} />;
  } else {
    body = (
      <div className="flex flex-col gap-5">
        <PriceBlock label={priceLabel} value={basePrice} />
        <ReadyBody model={model} title={title} auction={auction} />
      </div>
    );
  }

  const showReminder = phase === "scheduled";
  const followers = likes === 1 ? "1 persona lo sigue" : `${likes.toLocaleString("es-CO")} personas lo siguen`;

  return (
    <section
      aria-label={`Subasta #${auction.id} de este ${kindLabel}`}
      className="overflow-hidden rounded-2xl border border-border-light bg-surface-light shadow-card"
    >
      <CountdownHeader
        auctionId={auction.id}
        phase={phase}
        categoryId={auction.category_id}
        startsAt={model.startsAt}
        endsAt={model.endsAt}
        extendedAt={model.extension?.at}
      />

      <div className="px-5 py-5">{body}</div>

      {showReminder && (
        <Section>
          <h3 className="text-label-m text-text-primary">Te avisamos cuando empiece</h3>
          <p className="mt-1 text-label-s text-text-secondary">
            Recibe un WhatsApp cuando abra la subasta de este {kindLabel} y unos minutos antes de que cierre.
          </p>
          <a
            href={whatsappUrl(whatsappMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border-[1.5px] border-whatsapp px-5 text-label-m text-[#128c4a] hover:bg-whatsapp/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp"
          >
            <WhatsappIcon size={18} className="text-whatsapp" />
            Avísame por WhatsApp
            <span className="sr-only"> (se abre WhatsApp en una pestaña nueva)</span>
          </a>
        </Section>
      )}

      <Section className="flex flex-col gap-3">
        <button
          type="button"
          onClick={onToggleLike}
          aria-pressed={liked}
          className={`inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border-[1.5px] px-5 text-label-m transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
            liked
              ? "border-action-primary bg-[#fdecee] text-action-primary"
              : "border-text-primary text-text-primary hover:bg-surface-light-2"
          }`}
        >
          <HeartIcon size={18} filled={liked} className={liked ? "animate-heart-pop" : undefined} />
          {liked ? "Siguiendo" : `Seguir este ${kindLabel}`}
        </button>
        <p className="flex items-center justify-center gap-1.5 text-caption text-text-tertiary">
          <EyeIcon size={14} />
          <span>{views === 1 ? "1 vista" : `${views.toLocaleString("es-CO")} vistas`}</span>
          <span aria-hidden="true">·</span>
          <HeartIcon size={14} />
          <span>{followers}</span>
        </p>
      </Section>

      <ToastStack toasts={toasts} onDismiss={dismiss} />
    </section>
  );
};

export default BidPanel;
