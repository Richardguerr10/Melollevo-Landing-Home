import { categoryColor } from "@/shared/lib/categoryColors";
import { useNow } from "@/shared/hooks/useNow";

import { countdown, formatShortDate, pad2 } from "./format";
import { CalendarIcon } from "./icons";
import type { BiddingModel } from "./useBidding";

/**
 * Cabecera oscura del panel (Figma "Detalle de vehículo v3.1"): estado de la
 * subasta, número, cuenta regresiva y horario en hora de Bogotá.
 */
interface Props {
  auctionId: number;
  phase: BiddingModel["phase"];
  /** Categoría de la subasta: color del chip "programada" / "en curso". */
  categoryId?: number;
  startsAt: Date | null;
  endsAt: Date | null;
  /** Marca de la última extensión: resalta el horario de cierre. */
  extendedAt?: number | null;
}

const Chip = ({ phase, categoryId }: { phase: Props["phase"]; categoryId?: number }) => {
  if (phase === "scheduled") {
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold text-white ${categoryColor(categoryId).solid}`}>
        <CalendarIcon size={14} />
        Subasta programada
      </span>
    );
  }
  if (phase === "finished") {
    return (
      <span className="inline-flex items-center rounded-full bg-status-scheduled px-2.5 py-1 text-[12px] font-semibold text-surface-light">
        Subasta finalizada
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold text-surface-light ${categoryColor(categoryId).solid}`}>
      <span className="relative flex size-2" aria-hidden="true">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-surface-light opacity-70 motion-reduce:animate-none" />
        <span className="relative inline-flex size-2 rounded-full bg-surface-light" />
      </span>
      Subasta en curso
    </span>
  );
};

const Box = ({ value, label }: { value: string; label: string }) => (
  <div className="flex flex-1 flex-col items-center rounded-lg bg-surface-dark-2 px-1 py-2">
    <span className="font-display text-[32px] leading-[34px] text-text-on-dark tabular-nums">{value}</span>
    <span className="text-[11px] leading-4 text-text-on-dark-muted">{label}</span>
  </div>
);

export const CountdownHeader = ({ auctionId, phase, categoryId, startsAt, endsAt, extendedAt }: Props) => {
  const now = useNow();
  const target = phase === "scheduled" ? startsAt : endsAt;
  const c = countdown(target, now);
  const recentlyExtended = !!extendedAt && now - extendedAt < 15_000;

  const lead =
    phase === "scheduled"
      ? "La subasta abre en"
      : phase === "finished"
        ? "La subasta finalizó"
        : phase === "closing"
          ? "La subasta está cerrando"
          : "La subasta cierra en";

  return (
    <div className="rounded-t-2xl bg-bg-dark px-5 pt-5 pb-4 text-text-on-dark">
      <div className="flex items-center justify-between gap-3">
        <Chip phase={phase} categoryId={categoryId} />
        <span className="font-display text-[18px] leading-5 tracking-[0.5px] text-text-on-dark-muted uppercase">
          Subasta: <span className="text-text-on-dark">#{auctionId}</span>
        </span>
      </div>

      <p className="mt-4 text-label-s text-text-on-dark-muted">{lead}</p>

      {phase !== "finished" && (
        <div
          className="mt-2 flex gap-2"
          role="timer"
          aria-label={`${c.days} días, ${c.hours} horas, ${c.minutes} minutos y ${c.seconds} segundos`}
        >
          <Box value={pad2(c.days)} label="días" />
          <Box value={pad2(c.hours)} label="horas" />
          <Box value={pad2(c.minutes)} label="min" />
          <Box value={pad2(c.seconds)} label="seg" />
        </div>
      )}

      <p className="mt-3 text-caption text-text-on-dark-muted">
        {phase === "finished" ? (
          <>Cerró: {formatShortDate(endsAt)}</>
        ) : (
          <>
            Abre: {formatShortDate(startsAt)} ·{" "}
            <span className={recentlyExtended ? "rounded bg-brand-red/90 px-1 text-surface-light" : undefined}>
              Cierra: {formatShortDate(endsAt)}
            </span>
          </>
        )}
      </p>
    </div>
  );
};
