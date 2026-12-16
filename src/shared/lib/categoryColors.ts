/**
 * Color de la categoría de la subasta (tbl_categories), el mismo de getCategoryColor
 * del front principal (Melollevo_Front/src/utils/defaults.ts): identifica la categoría
 * en todo lo que cuenta el tiempo ("Abre en" / "Cierra en").
 *
 *   1 Subasta Vehículos → azul #6cbfd0     2 Subasta Litigios → ámbar / naranja
 *   3 Subasta Lotes     → rojo             4 Subasta Solvencia → mostaza
 */
export interface CategoryColor {
  /** Fondo sólido: franja de la tarjeta de evento y chips del detalle (texto blanco). */
  solid: string;
  /** Recuadros de la cuenta regresiva sobre la foto de las tarjetas (traslúcidos). */
  glass: string;
}

const COLORS: Record<number, CategoryColor> = {
  1: { solid: "bg-[#6cbfd0]", glass: "border-[#6cbfd0] bg-[#3f8f9fb3]" },
  2: { solid: "bg-linear-to-r from-amber-500 to-orange-600", glass: "border-amber-500 bg-[#b45309b3]" },
  3: { solid: "bg-linear-to-r from-red-500 to-red-600", glass: "border-[#ea5454] bg-[#ac5151b3]" },
  4: { solid: "bg-linear-to-r from-yellow-600 to-yellow-700", glass: "border-yellow-600 bg-[#a16207b3]" },
};

const DEFAULT: CategoryColor = { solid: "bg-gray-500", glass: "border-[#616161] bg-[#1e1e1eb3]" };

/** Las subastas por lotes son la categoría 3. */
export const LOTS_CATEGORY = 3;

export const categoryColor = (categoryId: number | null | undefined): CategoryColor =>
  (categoryId != null && COLORS[categoryId]) || DEFAULT;
