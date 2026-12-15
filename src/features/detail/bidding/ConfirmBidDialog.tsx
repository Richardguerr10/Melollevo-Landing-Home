import { useEffect, useId, useRef } from "react";

import { formatCop } from "./format";
import { AlertIcon } from "./icons";

/**
 * Confirmación de la puja (ConfirmationModal del front principal). Usa <dialog>
 * modal: el navegador atrapa el foco, Escape cancela y, al cerrar, el foco vuelve
 * al botón "Pujar".
 */
interface Props {
  open: boolean;
  amount: number;
  title: string;
  sending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmBidDialog = ({ open, amount, title, sending, onCancel, onConfirm }: Props) => {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog.open) dialog.showModal();
    // Puja vinculante: el foco arranca en "Cancelar" para no confirmar con un Enter de más.
    cancelRef.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
      opener?.focus();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={descId}
      onCancel={e => {
        e.preventDefault();
        if (!sending) onCancel();
      }}
      onClick={e => {
        if (e.target === ref.current && !sending) onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-surface-light p-0 text-text-primary shadow-2xl backdrop:bg-black/60"
    >
      <div className="p-6">
        <div className="flex items-center gap-2 text-action-primary">
          <AlertIcon size={20} />
          <h2 id={titleId} className="font-display text-[28px] leading-8 tracking-[0.3px] text-text-primary">
            Confirma tu puja
          </h2>
        </div>
        <p id={descId} className="mt-3 text-[15px] leading-6 text-text-secondary">
          ¿Confirmas tu puja de <strong className="text-text-primary">{formatCop(amount)}</strong> por{" "}
          <strong className="text-text-primary">{title}</strong>? Las pujas son vinculantes.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={sending}
            className="min-h-11 flex-1 rounded-lg border-[1.5px] border-text-primary px-5 text-label-m hover:bg-surface-light-2 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={sending}
            aria-busy={sending}
            className="min-h-11 flex-1 rounded-lg bg-action-primary px-5 text-label-m text-surface-light hover:bg-action-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-primary disabled:opacity-60"
          >
            {sending ? "Enviando puja…" : "Confirmar puja"}
          </button>
        </div>
      </div>
    </dialog>
  );
};
