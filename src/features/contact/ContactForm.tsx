import { type FormEvent, type KeyboardEvent, type ReactNode, useState } from "react";

import { Button } from "@/components/ui/Button";
import { LineIcon } from "@/components/ui/LineIcon";
import { LegalDocLink } from "@/components/ui/LegalDocLink";
import {
  type ContactField,
  type ContactMessageInput,
  ContactSendError,
  ContactService,
  type ContactTopic,
} from "@/services/contact.service";

import { type ContactErrors, FIELD_ORDER, MESSAGE_MAX, normalizePhone, validateContact } from "./validation";

const TOPICS: { code: ContactTopic; label: string }[] = [
  { code: "buy", label: "Quiero comprar" },
  { code: "sell", label: "Quiero vender o consignar" },
  { code: "registration", label: "Registro y cuenta" },
  { code: "payments", label: "Garantía y pagos" },
  { code: "delivery", label: "Entrega y traspaso" },
  { code: "other", label: "Otro" },
];

const EMPTY: ContactMessageInput = {
  topic: "buy",
  full_name: "",
  phone: "",
  email: "",
  city: "",
  reference: "",
  message: "",
  accepted_data_policy: false,
  website: "",
};

const fieldId = (field: ContactField) => `contact-${field}`;
const errorId = (field: ContactField) => `contact-${field}-error`;

/** Foco al primer campo con error (en el tema, al chip elegido o al primero). */
const focusFirstError = (errors: ContactErrors) => {
  const first = FIELD_ORDER.find(f => errors[f]);
  if (!first) return;
  const el =
    first === "topic"
      ? document.querySelector<HTMLElement>(`#${fieldId("topic")} [aria-checked="true"], #${fieldId("topic")} [role="radio"]`)
      : document.getElementById(fieldId(first));
  el?.focus();
};

type Status = "idle" | "sending" | "sent";

/** Formulario "Escríbenos" de Contáctanos v3.1: tema, datos de contacto y mensaje. */
export const ContactForm = () => {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [sendError, setSendError] = useState<string | null>(null);

  const set = <K extends ContactField>(field: K, value: ContactMessageInput[K]) => {
    setValues(v => ({ ...v, [field]: value }));
    // El error se borra al corregir; se vuelve a validar al enviar.
    if (errors[field])
      setErrors(prev => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (status === "sending") return;
    setSendError(null);
    const found = validateContact(values);
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirstError(found);
      return;
    }
    setStatus("sending");
    try {
      await ContactService.send({
        ...values,
        full_name: values.full_name.trim().replace(/\s+/g, " "),
        phone: normalizePhone(values.phone) ?? values.phone,
        email: values.email.trim(),
        city: values.city.trim(),
        reference: values.reference.trim(),
        message: values.message.trim(),
      });
      setStatus("sent");
    } catch (error) {
      setStatus("idle");
      const err = error instanceof ContactSendError ? error : new ContactSendError("");
      if (Object.keys(err.fields).length) {
        setErrors(err.fields);
        focusFirstError(err.fields);
      } else {
        setSendError(err.message || "No pudimos enviar tu mensaje. Intenta de nuevo o escríbenos por WhatsApp.");
      }
    }
  };

  const reset = () => {
    setValues(EMPTY);
    setErrors({});
    setSendError(null);
    setStatus("idle");
  };

  if (status === "sent") {
    return (
      <div role="status" className="flex flex-col items-center gap-4 py-16 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-[#e6f9ee] text-[#128c4a]">
          <LineIcon name="check" size={32} strokeWidth={2.4} />
        </span>
        <h3 className="font-display text-[32px] leading-[34px] tracking-[0.3px] text-text-primary">
          ¡Mensaje enviado!
        </h3>
        <p className="max-w-[360px] text-[15px] leading-[22px] text-text-secondary">
          Te responderemos al correo o celular que registraste.
        </p>
        <Button variant="secondary" onClick={reset} className="mt-2">
          Enviar otro mensaje
        </Button>
      </div>
    );
  }

  const sending = status === "sending";

  return (
    <form noValidate onSubmit={submit} className="relative flex flex-col gap-6" aria-busy={sending}>
      <div className="flex flex-col gap-2">
        <h2 className="font-display text-[32px] leading-[34px] tracking-[0.3px] text-text-primary">Escríbenos</h2>
        <p className="text-[15px] leading-[22px] text-text-secondary">
          Déjanos tus datos y tu consulta. Te responderemos al correo o celular que registres.
        </p>
      </div>

      <TopicPicker value={values.topic} onChange={t => set("topic", t)} error={errors.topic} />

      <Field field="full_name" label="Nombre completo *" error={errors.full_name}>
        <TextInput
          field="full_name"
          value={values.full_name}
          onChange={v => set("full_name", v)}
          error={errors.full_name}
          placeholder="Ej: Carlos Méndez"
          autoComplete="name"
        />
      </Field>

      <div className="grid gap-6 sm:grid-cols-2 sm:gap-4">
        <Field field="phone" label="Celular *" error={errors.phone}>
          <TextInput
            field="phone"
            type="tel"
            inputMode="tel"
            value={values.phone}
            onChange={v => set("phone", v)}
            error={errors.phone}
            placeholder="Ej: 300 123 4567"
            autoComplete="tel"
          />
        </Field>
        <Field field="email" label="Correo electrónico *" error={errors.email}>
          <TextInput
            field="email"
            type="email"
            value={values.email}
            onChange={v => set("email", v)}
            error={errors.email}
            placeholder="Ej: cmendez@correo.com"
            autoComplete="email"
          />
        </Field>
        <Field field="city" label="Ciudad" error={errors.city}>
          <TextInput
            field="city"
            value={values.city}
            onChange={v => set("city", v)}
            error={errors.city}
            placeholder="Ej: Bogotá"
            autoComplete="address-level2"
          />
        </Field>
        <Field field="reference" label="Subasta, lote o placa (opcional)" error={errors.reference}>
          <TextInput
            field="reference"
            value={values.reference}
            onChange={v => set("reference", v)}
            error={errors.reference}
            placeholder="Ej: Subasta #457 o DSP 866"
          />
        </Field>
      </div>

      <Field field="message" label="Mensaje *" error={errors.message}>
        <div className="relative">
          <textarea
            id={fieldId("message")}
            value={values.message}
            onChange={e => set("message", e.target.value)}
            maxLength={MESSAGE_MAX}
            placeholder="Cuéntanos en qué te podemos ayudar"
            aria-invalid={!!errors.message}
            aria-describedby={`${errors.message ? errorId("message") : ""} contact-message-count`.trim()}
            className={`${inputClass(!!errors.message)} block h-[90px] resize-y pt-3 pb-6`}
          />
          <span
            id="contact-message-count"
            className="pointer-events-none absolute right-3 bottom-2 text-[12px] text-text-tertiary tabular-nums"
          >
            {values.message.length}/{MESSAGE_MAX}
          </span>
        </div>
      </Field>

      {/* Trampa para bots: invisible para personas y lectores de pantalla. */}
      <div aria-hidden className="absolute -left-[9999px] size-px overflow-hidden">
        <label>
          Sitio web
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={values.website}
            onChange={e => set("website", e.target.value)}
          />
        </label>
      </div>

      {sendError && (
        <p role="alert" className="rounded-lg border border-[#f3c2c2] bg-[#fff3f3] px-4 py-3 text-sm text-[#b00000]">
          {sendError}
        </p>
      )}

      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <label className="flex cursor-pointer items-start gap-3 text-[13px] leading-[19px] text-text-secondary">
            <input
              id={fieldId("accepted_data_policy")}
              type="checkbox"
              checked={values.accepted_data_policy}
              onChange={e => set("accepted_data_policy", e.target.checked)}
              aria-invalid={!!errors.accepted_data_policy}
              aria-describedby={errors.accepted_data_policy ? errorId("accepted_data_policy") : undefined}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className={`mt-px flex size-6 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-text-primary ${
                values.accepted_data_policy
                  ? "border-text-primary bg-text-primary text-white"
                  : errors.accepted_data_policy
                    ? "border-[#d40000] bg-surface-light text-transparent"
                    : "border-[#d4d4d4] bg-surface-light text-transparent"
              }`}
            >
              <LineIcon name="check" size={14} strokeWidth={2.6} />
            </span>
            <span className="max-w-[380px]">
              Acepto la{" "}
              <LegalDocLink doc="Datos" className="font-medium text-text-primary underline underline-offset-2">
                Política de tratamiento de datos personales
              </LegalDocLink>{" "}
              y autorizo Melollevo para contactarme con fines comerciales
            </span>
          </label>
          {errors.accepted_data_policy && <ErrorText field="accepted_data_policy" text={errors.accepted_data_policy} />}
        </div>
        <Button
          type="submit"
          variant="primary"
          disabled={sending}
          aria-busy={sending}
          className="shrink-0"
          icon={
            sending ? (
              <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
            ) : (
              <LineIcon name="arrowRight" size={18} />
            )
          }
        >
          {sending ? "Enviando…" : "Enviar mensaje"}
        </Button>
      </div>
    </form>
  );
};

/** Chips de tema con semántica de radio: flechas para moverse, uno solo elegido. */
const TopicPicker = ({
  value,
  onChange,
  error,
}: {
  value: ContactTopic;
  onChange: (t: ContactTopic) => void;
  error?: string;
}) => {
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const delta = ["ArrowRight", "ArrowDown"].includes(e.key) ? 1 : ["ArrowLeft", "ArrowUp"].includes(e.key) ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const i = TOPICS.findIndex(t => t.code === value);
    const next = TOPICS[(i + delta + TOPICS.length) % TOPICS.length];
    onChange(next.code);
    e.currentTarget.querySelector<HTMLElement>(`[data-code="${next.code}"]`)?.focus();
  };

  return (
    <div className="flex flex-col gap-2.5">
      <p id="contact-topic-label" className="text-[14px] font-medium text-text-primary">
        ¿Sobre qué nos escribes? *
      </p>
      <div
        id={fieldId("topic")}
        role="radiogroup"
        aria-labelledby="contact-topic-label"
        aria-invalid={!!error}
        aria-describedby={error ? errorId("topic") : undefined}
        onKeyDown={onKeyDown}
        className="flex flex-wrap gap-2"
      >
        {TOPICS.map(t => {
          const checked = value === t.code;
          return (
            <button
              key={t.code}
              type="button"
              role="radio"
              aria-checked={checked}
              data-code={t.code}
              tabIndex={checked || !value ? 0 : -1}
              onClick={() => onChange(t.code)}
              className={`h-11 rounded-full border px-4 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-primary ${
                checked
                  ? "border-text-primary bg-text-primary text-white"
                  : "border-[#d4d4d4] bg-surface-light text-text-secondary hover:border-text-secondary"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>
      {error && <ErrorText field="topic" text={error} />}
    </div>
  );
};

const inputClass = (invalid: boolean) =>
  [
    "w-full rounded-md border bg-surface-light px-3.5 text-[15px] text-text-primary placeholder:text-[#9a9a9a]",
    "focus:outline-2 focus:outline-offset-0",
    invalid
      ? "border-[#d40000] focus:outline-[#d40000]"
      : "border-[#d4d4d4] focus:border-text-primary focus:outline-text-primary",
  ].join(" ");

const Field = ({
  field,
  label,
  error,
  children,
}: {
  field: ContactField;
  label: string;
  error?: string;
  children: ReactNode;
}) => (
  <div className="flex min-w-0 flex-col gap-1.5">
    <label htmlFor={fieldId(field)} className="text-[14px] font-medium text-text-primary">
      {label}
    </label>
    {children}
    {error && <ErrorText field={field} text={error} />}
  </div>
);

const TextInput = ({
  field,
  value,
  onChange,
  error,
  ...rest
}: {
  field: ContactField;
  value: string;
  onChange: (v: string) => void;
  error?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) => (
  <input
    id={fieldId(field)}
    name={field}
    value={value}
    onChange={e => onChange(e.target.value)}
    aria-invalid={!!error}
    aria-describedby={error ? errorId(field) : undefined}
    className={`${inputClass(!!error)} h-[46px]`}
    {...rest}
  />
);

const ErrorText = ({ field, text }: { field: ContactField; text: string }) => (
  <p id={errorId(field)} className="text-[12px] leading-4 text-[#d40000]">
    {text}
  </p>
);
