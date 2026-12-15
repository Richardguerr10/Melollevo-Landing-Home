import xIcon from "@/assets/icons/icon-x.svg";

import type { AppliedFilter } from "../filters";

/** "Filtros aplicados" (121:7537): chips que se quitan con la X y "Borrar todo". */
export const AppliedFilters = ({
  filters,
  onRemove,
  onClear,
}: {
  filters: AppliedFilter[];
  onRemove: (filter: AppliedFilter) => void;
  onClear: () => void;
}) => {
  if (!filters.length) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-[13px] text-text-secondary">Filtrando por:</p>
        {filters.map(f => (
          <button
            key={f.id}
            type="button"
            onClick={() => onRemove(f)}
            aria-label={`Quitar filtro ${f.label}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-bg-dark py-[7px] pr-2.5 pl-3 text-[13px] font-medium text-surface-dark-1 transition-colors hover:bg-surface-light-2"
          >
            <img alt="" src={xIcon} width={14} height={14} />
            {f.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={onClear}
        className="text-[13px] text-text-primary underline hover:text-text-secondary"
      >
        Borrar todo
      </button>
    </div>
  );
};
