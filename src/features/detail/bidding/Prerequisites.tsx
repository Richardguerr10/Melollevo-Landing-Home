import { useId, useState } from "react";

import { mainAppUrl } from "@/lib/links";
import { CLIENT_ROLE, type RequirementKey } from "@/types/bidding";

import { formatCop } from "./format";
import { ArrowRightIcon, CheckIcon, LockIcon } from "./icons";
import type { ToastTone } from "./useToasts";
import type { BiddingModel } from "./useBidding";

/**
 * Requisitos para pujar, en el orden del front principal. Depósito, firma y
 * términos se resuelven en el front principal (ContractUserPage,
 * /users/auctions/contract/me: DepositRequiredCard y ContractNotSignedCard llevan
 * allá); las condiciones particulares se aceptan aquí mismo, como el modal
 * PendingPolicy / LotPendingPolicy.
 */
interface Props {
  model: BiddingModel;
  kindLabel: "vehículo" | "lote";
  guaranteeAmount: number;
  notify: (tone: ToastTone, message: string) => void;
}

/** Página del front principal donde se paga el depósito, se firma y se aceptan los términos. */
const CONTRACT_PAGE = mainAppUrl("/users/auctions/contract/me");

/**
 * Con sesión activa no se guarda redirectPath: el front principal solo lo usa tras
 * un login y, si quedara guardado, secuestraría el próximo inicio de sesión.
 */
const goToMainApp = (url: string) => {
  window.location.assign(url);
};

const COPY: Record<Exclude<RequirementKey, "policy">, { title: string; body: (g: string, k: string) => string; cta: string }> = {
  deposit: {
    title: "Garantía de seriedad",
    body: g =>
      `Paga el depósito de ${g} por PSE o consignación bancaria. Es necesario para ofertar y participar en las subastas.`,
    cta: "Pagar garantía",
  },
  signature: {
    title: "Firma del contrato",
    body: (_g, k) => `Firma el contrato de participación para poder ofertar por este ${k}.`,
    cta: "Firmar contrato",
  },
  terms: {
    title: "Términos y tratamiento de datos",
    body: () => "Acepta la versión vigente de los términos y condiciones y de la política de tratamiento de datos.",
    cta: "Revisar y aceptar",
  },
};

const StepMark = ({ met, index, active }: { met: boolean; index: number; active: boolean }) => (
  <span
    className={`grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-semibold ${
      met
        ? "bg-[#1f9d4c] text-surface-light"
        : active
          ? "bg-action-primary text-surface-light"
          : "bg-surface-light-2 text-text-tertiary"
    }`}
    aria-hidden="true"
  >
    {met ? <CheckIcon size={15} /> : index}
  </span>
);

const PolicyStep = ({ model, active, notify }: { model: BiddingModel; active: boolean; notify: Props["notify"] }) => {
  const [checked, setChecked] = useState(false);
  const [sending, setSending] = useState(false);
  const checkId = useId();
  if (!active) {
    return <p className="mt-1 text-caption text-text-tertiary">Disponible cuando completes los pasos anteriores.</p>;
  }
  const accept = async () => {
    setSending(true);
    const ok = await model.acceptPolicy();
    setSending(false);
    notify(
      ok ? "success" : "error",
      ok ? "Aceptaste las condiciones particulares de la subasta." : "No pudimos registrar tu aceptación. Intenta de nuevo.",
    );
  };
  return (
    <div className="mt-2 flex flex-col gap-3">
      {model.policy.documentUrl && (
        <a
          href={model.policy.documentUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1 self-start text-label-s font-semibold text-text-primary underline underline-offset-2"
        >
          Leer las condiciones (PDF)
          <span className="sr-only"> (se abre en una pestaña nueva)</span>
        </a>
      )}
      <label htmlFor={checkId} className="flex min-h-11 cursor-pointer items-start gap-3 text-label-s text-text-secondary">
        <input
          id={checkId}
          type="checkbox"
          checked={checked}
          onChange={e => setChecked(e.target.checked)}
          className="mt-0.5 size-5 shrink-0 accent-action-primary"
        />
        He leído y acepto las condiciones particulares de esta subasta
      </label>
      <button
        type="button"
        onClick={() => void accept()}
        disabled={!checked || sending}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-action-primary px-6 text-label-m text-surface-light hover:bg-action-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-primary disabled:opacity-50"
      >
        {sending ? "Registrando…" : "Aceptar condiciones"}
      </button>
    </div>
  );
};

export const Prerequisites = ({ model, kindLabel, guaranteeAmount, notify }: Props) => {
  const { requirements, bidder } = model;
  const firstPending = requirements.findIndex(r => !r.met);
  const pending = requirements.filter(r => !r.met).length;
  const [checking, setChecking] = useState(false);
  const titleId = useId();
  const signatureMet = requirements.find(r => r.key === "signature")?.met ?? true;

  // Personal de back-office sin contrato: el front principal no le muestra el formulario.
  if (bidder && bidder.role !== CLIENT_ROLE && requirements.some(r => r.key === "signature" && !r.met)) {
    return (
      <p className="rounded-xl bg-surface-light-2 px-4 py-3 text-label-s text-text-secondary">
        Esta cuenta no puede ofertar. Ingresa con una cuenta de cliente para participar.
      </p>
    );
  }

  const recheck = async () => {
    setChecking(true);
    await model.refreshUser();
    setChecking(false);
  };

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <div className="flex items-start gap-2">
        <LockIcon size={18} className="mt-0.5 shrink-0 text-action-primary" />
        <div>
          <h3 id={titleId} className="text-label-m text-text-primary">
            Completa tu inscripción para pujar
          </h3>
          <p className="text-caption text-text-tertiary">
            {pending === 1 ? "Te falta 1 paso" : `Te faltan ${pending} pasos`} para participar en esta subasta.
          </p>
        </div>
      </div>

      <ol className="flex flex-col gap-3">
        {requirements.map((r, i) => {
          const active = i === firstPending;
          const title = r.key === "policy" ? "Condiciones particulares de la subasta" : COPY[r.key].title;
          return (
            <li
              key={r.key}
              className={`flex gap-3 rounded-xl border p-3 ${active ? "border-text-primary" : "border-border-light"}`}
              aria-current={active ? "step" : undefined}
            >
              <StepMark met={r.met} index={i + 1} active={active} />
              <div className="min-w-0 flex-1">
                <p className={`text-label-s font-semibold ${r.met ? "text-text-tertiary" : "text-text-primary"}`}>
                  {title}
                  <span className="sr-only">{r.met ? " (completado)" : " (pendiente)"}</span>
                </p>
                {!r.met && r.key !== "policy" && (
                  <>
                    <p className="mt-1 text-caption text-text-secondary">
                      {COPY[r.key].body(formatCop(guaranteeAmount), kindLabel)}
                    </p>
                    {active && (
                      <button
                        type="button"
                        onClick={() => goToMainApp(CONTRACT_PAGE)}
                        className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-action-primary px-6 text-label-m text-surface-light hover:bg-action-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-primary"
                      >
                        {COPY[r.key].cta}
                        <ArrowRightIcon size={18} />
                      </button>
                    )}
                  </>
                )}
                {!r.met && r.key === "policy" && (
                  // AuctionDetails.tsx: las condiciones particulares solo exigen el contrato firmado.
                  <PolicyStep model={model} active={signatureMet} notify={notify} />
                )}
              </div>
            </li>
          );
        })}
      </ol>

      <button
        type="button"
        onClick={() => void recheck()}
        disabled={checking}
        className="min-h-11 self-center text-label-s text-text-secondary underline underline-offset-2 hover:text-text-primary disabled:opacity-60"
      >
        {checking ? "Verificando…" : "Ya lo hice, verificar de nuevo"}
      </button>
    </section>
  );
};
