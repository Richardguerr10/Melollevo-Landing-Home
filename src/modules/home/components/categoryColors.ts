import type { LandingEvent } from "../model";

/**
 * Colores por categoría de subasta: los mismos de getCategoryColor
 * (Melollevo_Front/src/utils/defaults.ts) que usaba el home anterior.
 */
const CATEGORY_COLORS: Record<number, string> = {
  1: "bg-[#6cbfd0]", // Subasta Vehículos (primary-custom-blue)
  2: "bg-linear-to-r from-amber-500 to-orange-600", // Subasta Litigios
  3: "bg-linear-to-r from-red-500 to-red-600", // Subasta Lotes
  4: "bg-linear-to-r from-yellow-600 to-yellow-700", // Subasta Solvencia
};
const DEFAULT_COLOR = "bg-gray-500";
/** Las subastas por lotes van siempre en rojo (BatchAuctionCard del home anterior). */
const LOTS_COLOR = "bg-red-500";

/** Fondo de la franja de la tarjeta de evento según su categoría (mismos colores del home anterior). */
export const categoryBandClass = (event: LandingEvent) =>
  event.kind === "lots" ? LOTS_COLOR : (event.categoryId != null && CATEGORY_COLORS[event.categoryId]) || DEFAULT_COLOR;
