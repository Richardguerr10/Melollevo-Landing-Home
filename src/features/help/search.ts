import type { FaqItem, FaqTopic } from "./faqs";

/**
 * Búsqueda local de preguntas, sin tildes ni mayúsculas. Cada palabra se compara
 * por raíz contra el inicio de las palabras de la pregunta y la respuesta
 * ("pago" encuentra "pagar", "registro" encuentra "registrarme"). Se muestran las
 * preguntas que más palabras de la búsqueda contienen: así un chip como
 * "Plazo de pago" no queda vacío porque ninguna respuesta diga "plazo".
 */
const STOPWORDS = new Set(
  "a al como con cual de del el en es la las lo los me mi o para por que se si su un una y".split(" "),
);

export const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

const words = (text: string) => normalize(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** Raíz corta: quita la terminación para tolerar plural y conjugación. */
const stem = (word: string) => (word.length >= 6 ? word.slice(0, -2) : word.length >= 4 ? word.slice(0, -1) : word);

const terms = (query: string) => {
  const all = words(query);
  const meaningful = all.filter(w => !STOPWORDS.has(w));
  return (meaningful.length ? meaningful : all).map(stem);
};

const score = (item: FaqItem, stems: string[]) => {
  const haystack = words(`${item.q} ${item.a ?? ""}`);
  return stems.filter(s => haystack.some(w => w.startsWith(s))).length;
};

/** Temas con solo las preguntas que coinciden (los temas sin coincidencias no se devuelven). */
export const searchFaqs = (topics: FaqTopic[], query: string): FaqTopic[] => {
  const stems = terms(query);
  if (!stems.length) return topics;
  const scored = topics.map(t => ({ topic: t, scores: t.items.map(item => score(item, stems)) }));
  const best = Math.max(0, ...scored.flatMap(s => s.scores));
  if (best === 0) return [];
  return scored
    .map(({ topic, scores }) => ({ ...topic, items: topic.items.filter((_, i) => scores[i] === best) }))
    .filter(t => t.items.length > 0);
};
