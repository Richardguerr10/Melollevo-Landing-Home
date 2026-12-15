import type { ContactField, ContactMessageInput } from "@/services/contact.service";

/**
 * Validación del formulario, igual a la del servicio Go: así el usuario ve los
 * errores sin esperar la respuesta, y el 422 del servidor queda como respaldo.
 */
export const MESSAGE_MAX = 500;
const MESSAGE_MIN = 10;

export type ContactErrors = Partial<Record<ContactField, string>>;

/** Celular colombiano: 10 dígitos que empiezan por 3. Acepta espacios, guiones y +57. */
export const normalizePhone = (value: string) => {
  const digits = value.replace(/[\s\-().]/g, "").replace(/^\+?57(?=3\d{9}$)/, "");
  return /^3\d{9}$/.test(digits) ? digits : null;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const validateContact = (v: ContactMessageInput): ContactErrors => {
  const errors: ContactErrors = {};
  if (!v.topic) errors.topic = "Elige el tema de tu mensaje.";

  const name = v.full_name.trim();
  if (!name) errors.full_name = "Escribe tu nombre completo.";
  else if (name.split(/\s+/).length < 2) errors.full_name = "Escribe tu nombre y apellido.";

  if (!v.phone.trim()) errors.phone = "Escribe tu número de celular.";
  else if (!normalizePhone(v.phone)) errors.phone = "Escribe un celular de 10 dígitos que empiece por 3.";

  if (!v.email.trim()) errors.email = "Escribe tu correo electrónico.";
  else if (!EMAIL.test(v.email.trim())) errors.email = "Escribe un correo válido, ej: nombre@correo.com.";

  const message = v.message.trim();
  if (!message) errors.message = "Cuéntanos en qué te podemos ayudar.";
  else if (message.length < MESSAGE_MIN) errors.message = `Escribe al menos ${MESSAGE_MIN} caracteres.`;
  else if (message.length > MESSAGE_MAX) errors.message = `Máximo ${MESSAGE_MAX} caracteres.`;

  if (!v.accepted_data_policy) errors.accepted_data_policy = "Debes aceptar la política de tratamiento de datos.";
  return errors;
};

/** Orden visual de los campos: el foco va al primero con error. */
export const FIELD_ORDER: ContactField[] = [
  "topic",
  "full_name",
  "phone",
  "email",
  "city",
  "reference",
  "message",
  "accepted_data_policy",
];
