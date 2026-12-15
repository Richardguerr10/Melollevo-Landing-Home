import { useEffect, useId, useRef, useState } from "react";

import type { BidOutcome } from "@/types/bidding";

import { ConfirmBidDialog } from "./ConfirmBidDialog";
import { formatCop, formatCopTight, formatHour, formatThousands, parseDigits } from "./format";
import { ClockIcon } from "./icons";
import type { ToastTone } from "./useToasts";
import type { BiddingModel } from "./useBidding";

/**
 * Puja en vivo (estado en_linea). Replica BidsAuctions.tsx / LotBidsAuctions.tsx:
 * monto sugerido = actual + incremento, validación del mínimo, confirmación,
 * ajuste del monto cuando otro postor sube el precio y aviso con el mensaje del
 * backend.
 */
interface Props {
  model: BiddingModel;
  title: string;
  notify: (tone: ToastTone, message: string) => void;
}

const QUICK_STEPS = [1, 2, 5] as const;

const StatusChip = ({ model }: { model: BiddingModel }) => {
  if (model.isLeader) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f6ea] px-2.5 py-1 text-[12px] font-semibold text-[#14632f]">
        <span className="size-2 rounded-full bg-[#1f9d4c]" aria-hidden="true" />
        Vas ganando
      </span>
    );
  }
  if (model.hasBidHere) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fdecee] px-2.5 py-1 text-[12px] font-semibold text-action-primary">
        <span className="size-2 rounded-full bg-action-primary" aria-hidden="true" />
        Te superaron
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-light-2 px-2.5 py-1 text-[12px] font-semibold text-text-secondary">
      <span className="size-2 rounded-full bg-status-scheduled" aria-hidden="true" />
      Aún no has pujado
    </span>
  );
};

export const LiveBidding = ({ model, title, notify }: Props) => {
  const { currentPrice, minimumBid, increment, live, phase, extension } = model;
  const closing = phase === "closing";

  const [amount, setAmount] = useState(minimumBid);
  /** El usuario escribió su propio monto (no se pisa mientras siga siendo válido). */
  const edited = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();

  // Sin edición propia, el monto sigue al mínimo. Si otro postor deja el monto por
  // debajo del mínimo, se sube (BidsAuctions.tsx: "Recalcular oferta cuando el precio cambia").
  useEffect(() => {
    setAmount(prev => {
      if (edited.current && prev >= minimumBid) return prev;
      edited.current = false;
      return minimumBid;
    });
  }, [minimumBid]);

  // Confirmación abierta y el precio se movió por encima: se cierra (ConfirmationModal · onPriceChanged).
  useEffect(() => {
    if (confirming && !sending && amount < minimumBid) {
      setConfirming(false);
      notify("error", "Tu oferta es menor a la actual. Actualizamos el monto sugerido.");
    }
  }, [confirming, sending, amount, minimumBid, notify]);

  // Destello del precio cuando cambia.
  const [flash, setFlash] = useState(false);
  const prevPrice = useRef(currentPrice);
  useEffect(() => {
    if (prevPrice.current === currentPrice) return;
    prevPrice.current = currentPrice;
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 1200);
    return () => clearTimeout(t);
  }, [currentPrice]);

  // Aviso de extensión (TimeExtensionModal del front principal).
  const announced = useRef<number | null>(null);
  useEffect(() => {
    if (!extension || announced.current === extension.at) return;
    announced.current = extension.at;
    notify(
      "info",
      `La subasta se extendió${extension.minutesAdded ? ` ${extension.minutesAdded} min` : ""}. Nuevo cierre: ${formatHour(extension.newEnd)}.`,
    );
  }, [extension, notify]);

  const validate = (value: number) =>
    value < minimumBid
      ? `El valor mínimo de oferta es ${formatCop(minimumBid)} (incremento mínimo ${formatCop(increment)}).`
      : null;

  const onInput = (raw: string) => {
    const value = parseDigits(raw);
    setAmount(value);
    edited.current = true;
    setError(null);
  };

  const onQuick = (steps: number) => {
    setAmount(Math.max(currentPrice, minimumBid - increment) + steps * increment);
    edited.current = true;
    setError(null);
  };

  const openConfirm = () => {
    const problem = validate(amount);
    if (problem) {
      setError(problem);
      return;
    }
    setConfirming(true);
  };

  const submit = async () => {
    setSending(true);
    let outcome: BidOutcome;
    try {
      outcome = await model.placeBid(amount);
    } finally {
      setSending(false);
    }
    setConfirming(false);
    if (outcome.ok) {
      notify("success", `¡Puja enviada! Ofreciste ${formatCop(amount)}.`);
      edited.current = false;
      return;
    }
    if (outcome.priceMoved) edited.current = false;
    notify("error", outcome.message);
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="flex items-center justify-between gap-2">
          <p className="text-label-s text-text-secondary">Precio actual</p>
          <StatusChip model={model} />
        </div>
        <p
          className={`mt-1 -mx-2 rounded-lg px-2 font-display text-[44px] leading-[46px] tracking-[0.4px] tabular-nums transition-colors duration-700 ${
            flash ? "bg-[#fff1c2]" : "bg-transparent"
          }`}
          aria-live="polite"
          aria-atomic="true"
        >
          <span className="sr-only">Precio actual: </span>
          {formatCopTight(currentPrice)}
        </p>
        <p className="mt-1 text-caption text-text-tertiary">
          {live ? (
            <>
              {live.bidCount} {live.bidCount === 1 ? "puja" : "pujas"} · {live.participantCount}{" "}
              {live.participantCount === 1 ? "participante" : "participantes"}
            </>
          ) : (
            "Cargando el precio en vivo…"
          )}
          <span className="ml-2 inline-flex items-center gap-1">
            <span
              className={`size-1.5 rounded-full ${model.realtimeMode === "socket" ? "bg-[#1f9d4c]" : "bg-status-scheduled"}`}
              aria-hidden="true"
            />
            {model.realtimeMode === "socket" ? "En vivo" : "Se actualiza cada pocos segundos"}
          </span>
        </p>
      </div>

      {model.notice && (
        <div className="flex items-start gap-2 rounded-lg bg-surface-light-2 px-3 py-2 text-label-s text-text-secondary" role="status">
          <ClockIcon size={16} className="mt-0.5 shrink-0" />
          <span className="flex-1">{model.notice}</span>
          <button type="button" className="-my-2 -mr-2 grid size-11 place-items-center" onClick={model.dismissNotice} aria-label="Cerrar aviso">
            ×
          </button>
        </div>
      )}

      {closing ? (
        <div className="rounded-xl bg-surface-light-2 px-4 py-3 text-label-s text-text-secondary" role="status">
          La subasta está cerrando. Estamos procesando las últimas pujas y confirmando el resultado.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Pujas rápidas">
            {QUICK_STEPS.map(steps => (
              <button
                key={steps}
                type="button"
                onClick={() => onQuick(steps)}
                className="min-h-11 rounded-lg border-[1.5px] border-border-light px-2 text-label-s font-semibold text-text-primary hover:border-text-primary focus-visible:outline-2 focus-visible:outline-offset-2"
                aria-label={`Sumar ${steps} ${steps === 1 ? "incremento" : "incrementos"} (${formatCop(steps * increment)}) al precio actual`}
              >
                +{formatCopTight(steps * increment)}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor={inputId} className="text-label-s text-text-secondary">
              Tu oferta
            </label>
            <div
              className={`mt-1 flex min-h-12 items-center rounded-lg border-[1.5px] bg-surface-light px-3 focus-within:border-text-primary ${
                error ? "border-action-primary" : "border-border-light"
              }`}
            >
              <span className="text-label-m text-text-tertiary" aria-hidden="true">
                $
              </span>
              <input
                id={inputId}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={amount ? formatThousands(amount) : ""}
                onChange={e => onInput(e.target.value)}
                onBlur={() => setError(validate(amount))}
                onKeyDown={e => {
                  if (e.key === "Enter") openConfirm();
                }}
                aria-invalid={!!error}
                aria-describedby={error ? `${hintId} ${errorId}` : hintId}
                className="w-full bg-transparent px-2 py-2 text-[20px] font-semibold tabular-nums outline-none"
              />
            </div>
            <p id={hintId} className="mt-1 text-caption text-text-tertiary">
              Mínimo {formatCop(minimumBid)} · incremento {formatCop(increment)}
            </p>
            {error && (
              <p id={errorId} className="mt-1 text-caption font-semibold text-action-primary" role="alert">
                {error}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={openConfirm}
            disabled={!live || sending}
            className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-lg bg-action-primary px-6 py-4 text-label-m text-surface-light hover:bg-action-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-primary disabled:opacity-50"
          >
            Pujar {formatCop(amount)}
          </button>
          <p className="-mt-2 text-center text-caption text-text-tertiary">Las pujas son vinculantes.</p>
        </>
      )}

      <ConfirmBidDialog
        open={confirming}
        amount={amount}
        title={title}
        sending={sending}
        onCancel={() => setConfirming(false)}
        onConfirm={() => void submit()}
      />
    </div>
  );
};
