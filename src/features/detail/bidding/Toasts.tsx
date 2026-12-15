import { AlertIcon, CheckIcon, InfoIcon } from "./icons";
import type { Toast, ToastTone } from "./useToasts";

const toneClass: Record<ToastTone, string> = {
  success: "border-[#1f7a3a] bg-[#eaf7ee] text-[#14532d]",
  error: "border-action-primary bg-[#fdecee] text-[#7a0009]",
  info: "border-border-dark bg-bg-dark text-text-on-dark",
};

const ToneIcon = ({ tone }: { tone: ToastTone }) =>
  tone === "success" ? <CheckIcon size={18} /> : tone === "error" ? <AlertIcon size={18} /> : <InfoIcon size={18} />;

export const ToastStack = ({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) => (
  <div
    className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-6 sm:w-[360px]"
    aria-live="assertive"
    aria-relevant="additions"
  >
    {toasts.map(t => (
      <div
        key={t.id}
        role={t.tone === "error" ? "alert" : "status"}
        className={`pointer-events-auto flex w-full items-start gap-3 rounded-xl border-l-4 px-4 py-3 shadow-card ${toneClass[t.tone]}`}
      >
        <span className="mt-0.5 shrink-0">
          <ToneIcon tone={t.tone} />
        </span>
        <p className="flex-1 text-label-s">{t.message}</p>
        <button
          type="button"
          onClick={() => onDismiss(t.id)}
          className="-my-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-lg opacity-70 hover:opacity-100 focus-visible:outline-2"
          aria-label="Cerrar aviso"
        >
          ×
        </button>
      </div>
    ))}
  </div>
);
