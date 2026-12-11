import Sqids from "sqids";

/**
 * Copia exacta de Melollevo_Front/src/utils/publicId.ts: el código corto que va en
 * la URL de detalle de vehículos y lotes. NO cambiar alfabeto ni minLength, o los
 * enlaces generados aquí no abrirían en el front principal.
 */
const sqids = new Sqids({
  alphabet: "OZTlmFUsRzefxnySduDvjqGbPBkEYoiWQMIaLhVJKrgtcXCHNpwA",
  minLength: 8,
});

export const toPublicId = (id: number | string | null | undefined): string => {
  const n = Number(id);
  return Number.isSafeInteger(n) && n > 0 ? sqids.encode([n]) : "";
};
