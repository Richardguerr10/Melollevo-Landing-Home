const cop = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});
const integer = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 });

/** $98.000.000 */
export const formatPrice = (value?: number | null) => cop.format(Number(value) || 0).replace(/\s/g, "");

/** $84,5 M */
export const formatMillions = (value?: number | null) => `$${oneDecimal.format((Number(value) || 0) / 1_000_000)} M`;

/** 48.210 km */
export const formatKm = (value?: number | null) => `${integer.format(Number(value) || 0)} km`;

export const formatCount = (value: number) => integer.format(value);

export const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
