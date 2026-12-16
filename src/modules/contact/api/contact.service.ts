import axios from "axios";

import { createApi } from "@/shared/lib/http";

/**
 * Formulario de Contáctanos: POST /contact-messages del servicio Go (Melollevo_Go).
 * En desarrollo, vite.config.ts lo dirige a VITE_CONTACT_API_TARGET.
 */
const api = createApi("/contact-messages");

export type ContactTopic = "buy" | "sell" | "registration" | "payments" | "delivery" | "other";

export type ContactMessageInput = {
  topic: ContactTopic;
  full_name: string;
  phone: string;
  email: string;
  city: string;
  reference: string;
  message: string;
  accepted_data_policy: boolean;
  /** Trampa para bots: siempre vacío en un envío real. */
  website: string;
};

export type ContactField = keyof ContactMessageInput;

export type ContactMessageCreated = { ok: true; id: string | number; created_at: string };

/** Error del envío con lo que la vista necesita: mensaje y errores por campo (422). */
export class ContactSendError extends Error {
  readonly status?: number;
  readonly code?: string;
  readonly fields: Partial<Record<ContactField, string>>;

  constructor(
    message: string,
    opts: { status?: number; code?: string; fields?: Partial<Record<ContactField, string>> } = {},
  ) {
    super(message);
    this.name = "ContactSendError";
    this.status = opts.status;
    this.code = opts.code;
    this.fields = opts.fields ?? {};
  }
}

const FALLBACK = "No pudimos enviar tu mensaje. Intenta de nuevo o escríbenos por WhatsApp.";

type ErrorBody = { error?: string; message?: string; fields?: Record<string, unknown> };

const toSendError = (error: unknown): ContactSendError => {
  if (!axios.isAxiosError(error) || !error.response) return new ContactSendError(FALLBACK);
  const { status, data } = error.response;
  const body = (data && typeof data === "object" ? data : {}) as ErrorBody;
  const fields: Partial<Record<ContactField, string>> = {};
  for (const [key, value] of Object.entries(body.fields ?? {})) {
    if (typeof value === "string") fields[key as ContactField] = value;
  }
  // En 5xx el mensaje del servidor puede ser técnico: se muestra el genérico.
  const message = status < 500 && typeof body.message === "string" && body.message ? body.message : FALLBACK;
  return new ContactSendError(message, { status, code: body.error, fields });
};

export const ContactService = {
  async send(input: ContactMessageInput): Promise<ContactMessageCreated> {
    try {
      const { data } = await api.post<ContactMessageCreated>("", input, {
        headers: { "Content-Type": "application/json" },
      });
      return data;
    } catch (error) {
      throw toSendError(error);
    }
  },
};
