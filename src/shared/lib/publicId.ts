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

/**
 * Inverso de toPublicId: el id numérico del código de la URL. Acepta ids numéricos
 * sueltos (enlaces viejos). Solo vale la codificación canónica (Sqids admite varias
 * cadenas para el mismo número): cualquier otra devuelve null.
 */
export const fromPublicId = (code: string | null | undefined): number | null => {
  const value = (code ?? "").trim();
  if (!value) return null;
  if (/^\d+$/.test(value)) {
    const n = Number(value);
    return Number.isSafeInteger(n) && n > 0 ? n : null;
  }
  try {
    const [n, ...rest] = sqids.decode(value);
    if (n === undefined || rest.length > 0 || !Number.isSafeInteger(n) || n <= 0) return null;
    return sqids.encode([n]) === value ? n : null;
  } catch {
    return null;
  }
};
