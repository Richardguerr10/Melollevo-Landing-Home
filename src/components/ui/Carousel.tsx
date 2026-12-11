import caretLeft from "@/assets/icons/icon-caret-left-light.svg";

/** Flecha circular de los carruseles (Frame 12/13 del diseño). */
export const CarouselArrow = ({
  direction,
  onClick,
  label,
  className = "",
}: {
  direction: "prev" | "next";
  onClick: () => void;
  label: string;
  className?: string;
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    className={`flex size-8 shrink-0 items-center justify-center rounded-2xl border border-white bg-black/20 p-[7px] backdrop-blur-[1px] transition hover:bg-white/15 ${className}`}
  >
    <img alt="" src={caretLeft} className={`size-[18px] ${direction === "next" ? "rotate-180" : ""}`} />
  </button>
);

/** Indicador de página (Frame 16): el activo más ancho. */
export const CarouselDots = ({
  count,
  active,
  onSelect,
  label,
}: {
  count: number;
  active: number;
  onSelect: (i: number) => void;
  label: string;
}) =>
  count > 1 ? (
    <div className="flex items-center gap-[2.667px]" role="tablist" aria-label={label}>
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          type="button"
          role="tab"
          aria-selected={i === active}
          aria-label={`${label} ${i + 1}`}
          onClick={() => onSelect(i)}
          className={`h-1.5 rounded-[3.333px] transition-all ${
            i === active ? "w-6 bg-[#d9d9d9]" : "w-[12.667px] bg-white/50 hover:bg-white/70"
          }`}
        />
      ))}
    </div>
  ) : null;
