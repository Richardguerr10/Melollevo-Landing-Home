/**
 * Preguntas frecuentes v3.1 (Figma 633:1514), por tema.
 *
 * `a` es la respuesta; cada línea ("\n") se muestra como un renglón (listas).
 * `a: null` = el diseño solo trae la pregunta (aparece cerrada en Figma).
 * PENDIENTE NEGOCIO: redactar esas respuestas. Mientras tanto la página muestra
 * una invitación a escribir por WhatsApp.
 */
export type FaqItem = { q: string; a: string | null };

export type FaqTopicIcon =
  | "info"
  | "user"
  | "gavel"
  | "list"
  | "tag"
  | "card"
  | "store"
  | "truck"
  | "shield"
  | "question";

export type FaqTopic = { id: string; title: string; icon: FaqTopicIcon; items: FaqItem[] };

const INSPECTION =
  "Sí. Puedes solicitar una visita de inspección con anticipación al correo servicioalcliente@melollevo.com.co con el asunto “Visita de inspección”, indicando el nombre completo y número de identificación de las personas que realizarán la inspección.";
const TRAINING =
  "Sí. Solicítala al correo servicioalcliente@melollevo.com.co y uno de nuestros asesores se pondrá en contacto contigo.";
const SELL =
  "Contacta a nuestro equipo comercial a través de nuestros canales para evaluar tus vehículos, establecer el alcance y publicarlos en una subasta dentro de la plataforma.";

export const FAQ_TOPICS: FaqTopic[] = [
  {
    id: "about",
    title: "Sobre Melollevo",
    icon: "info",
    items: [
      {
        q: "¿Qué es Melollevo?",
        a: "Melollevo es una plataforma digital de subastas de vehículos que conecta compradores y vendedores mediante procesos transparentes, competitivos y en línea. Actúa como intermediario entre las partes.",
      },
      { q: "¿Qué tipo de vehículos se venden en Melollevo?", a: null },
      { q: "¿Quién puede participar en las subastas?", a: null },
      { q: "¿Registrarse tiene costo?", a: null },
    ],
  },
  {
    id: "registration",
    title: "Registro y acceso a la plataforma",
    icon: "user",
    items: [
      {
        q: "¿Cómo me registro en Melollevo?",
        a: "Debes crear una cuenta con tus datos personales o empresariales, aceptar los términos y condiciones y completar el proceso de validación.",
      },
      { q: "¿Qué requisitos debo cumplir para registrarme en Melollevo?", a: null },
      { q: "¿Por qué mi cuenta puede ser rechazada o no validada?", a: null },
      { q: "¿Cómo recupero mi contraseña?", a: null },
    ],
  },
  {
    id: "auctions",
    title: "Sobre las subastas",
    icon: "gavel",
    items: [
      {
        q: "¿Cómo funciona una subasta?",
        a: "Los participantes realizan ofertas en línea durante un tiempo determinado. El vehículo se adjudica a la oferta más alta, siempre que cumpla las condiciones internas y del vendedor.",
      },
      { q: "¿Siempre gana la oferta más alta?", a: null },
      { q: "¿Qué pasa si ofertan en los últimos minutos?", a: null },
      { q: "¿Puedo ver el vehículo antes de ofertar?", a: INSPECTION },
      { q: "¿Es obligatorio inspeccionar el vehículo?", a: null },
      { q: "¿Qué es una subasta de litigios?", a: null },
      { q: "¿Cómo sé cuándo hay una subasta?", a: null },
    ],
  },
  {
    id: "how-to-bid",
    title: "Cómo participar en una subasta",
    icon: "list",
    items: [
      {
        q: "¿Cómo participo en una subasta?",
        a: [
          "1. Regístrate en la plataforma.",
          "2. Acepta nuestros términos y condiciones.",
          "3. Activa tu garantía de seriedad.",
          "4. Selecciona la subasta de tu interés.",
          "5. Cumple los requisitos de participación.",
          "6. Realiza tu oferta durante el tiempo establecido.",
          "7. Espera la confirmación de adjudicación.",
        ].join("\n"),
      },
      { q: "¿Cuáles son las dinámicas de la subasta?", a: null },
      { q: "¿Qué es la garantía de seriedad?", a: null },
      { q: "¿La garantía se puede usar para pagar el vehículo?", a: null },
      { q: "¿La garantía es reembolsable?", a: null },
    ],
  },
  {
    id: "bidding-rules",
    title: "Ofertas y reglas de la subasta",
    icon: "tag",
    items: [
      {
        q: "¿Puedo retractarme de una oferta realizada?",
        a: "No. Todas las ofertas son obligatorias, irrevocables e irretractables.",
      },
      { q: "¿Qué pasa si gano y no pago?", a: null },
      { q: "¿Puedo ofertar varias veces?", a: null },
      { q: "¿Puedo transferir un vehículo adjudicado a otra persona?", a: null },
    ],
  },
  {
    id: "payment",
    title: "Pago",
    icon: "card",
    items: [
      { q: "¿Cuánto tiempo tengo para pagar si gano?", a: "Debes pagar el valor total en máximo 3 días hábiles." },
      { q: "¿Cómo se realiza el pago?", a: null },
      { q: "¿Puedo pagar por partes?", a: null },
    ],
  },
  {
    id: "selling",
    title: "Servicio de comercialización de vehículos",
    icon: "store",
    items: [{ q: "¿Cómo vendo un vehículo en Melollevo?", a: SELL }],
  },
  {
    id: "delivery",
    title: "Entrega y traspaso",
    icon: "truck",
    items: [
      {
        q: "¿Quién paga el traspaso y otros gastos?",
        a: ["El comprador asume:", "• Traspaso", "• Impuestos", "• SOAT", "• Revisión técnico-mecánica", "• Transporte"].join("\n"),
      },
      { q: "¿Cuánto tarda el traspaso?", a: null },
      { q: "¿Cuándo debo retirar el vehículo?", a: null },
    ],
  },
  {
    id: "security",
    title: "Seguridad y condiciones",
    icon: "shield",
    items: [
      { q: "¿Los vehículos tienen garantía?", a: "No. Los vehículos se venden sin garantía, salvo indicación contraria." },
      { q: "¿Melollevo responde por el estado del vehículo?", a: null },
      { q: "¿Es seguro comprar en Melollevo?", a: null },
    ],
  },
  {
    id: "other",
    title: "Otras preguntas",
    icon: "question",
    items: [
      { q: "¿Puedo solicitar una capacitación sobre cómo participar en Melollevo?", a: TRAINING },
      { q: "¿Los vehículos tienen peritaje o información sobre su estado?", a: null },
      { q: "¿Qué costos adicionales debo tener en cuenta si se me adjudica un vehículo?", a: null },
      { q: "¿Qué pasa si hay fallas técnicas durante la subasta?", a: null },
      { q: "¿Puedo perder la adjudicación después de ganar?", a: null },
    ],
  },
];

/** Chips "Búsquedas frecuentes" del buscador del hero. */
export const FAQ_QUICK_SEARCHES = ["Garantía de seriedad", "Traspaso", "Plazo de pago", "Visita de inspección", "Registro"];

/** Las 4 preguntas del bloque de la página Contáctanos (630:1010). */
export const CONTACT_FAQS: FaqItem[] = [
  { q: "¿Puedo ver el vehículo antes de ofertar?", a: INSPECTION },
  { q: "¿Puedo solicitar una capacitación sobre cómo participar?", a: TRAINING },
  { q: "¿Cómo vendo un vehículo en Melollevo?", a: SELL },
  { q: "¿Registrarse tiene costo?", a: null },
];
