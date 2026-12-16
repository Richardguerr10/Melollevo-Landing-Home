import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import caretDown from "@/assets/icons/icon-caret-down.svg";

export interface FilterOption {
  value: string;
  label: string;
}

/** Estilo de la píldora (filter/* del diseño): oscura cuando está activa. */
const pillClass = (active: boolean) =>
  `flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-label-s transition-colors disabled:opacity-40 ${
    active
      ? "border-text-primary bg-text-primary text-surface-light"
      : "border-border-light bg-surface-light text-text-primary hover:border-text-tertiary"
  }`;

/** Píldora sin lista (p. ej. un orden): se activa y desactiva con un clic. */
export const FilterPill = ({
  label,
  active,
  onToggle,
}: {
  label: string;
  active: boolean;
  onToggle: () => void;
}) => (
  <button type="button" aria-pressed={active} onClick={onToggle} className={`shrink-0 ${pillClass(active)}`}>
    {label}
  </button>
);

/** Píldora de filtro del catálogo (filter/* del diseño) con su lista de opciones. */
export const FilterDropdown = ({
  label,
  value,
  options,
  onChange,
  allLabel = "Todos",
  disabled,
}: {
  label: string;
  value?: string;
  options: FilterOption[];
  onChange: (value: string | undefined) => void;
  allLabel?: string;
  disabled?: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const selected = options.find(o => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!ref.current?.contains(t) && !sheetRef.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const pick = (v: string | undefined) => {
    onChange(v);
    setOpen(false);
  };
  const listProps = { id: listId, label, allLabel, options, value, selected: !!selected, pick };

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(o => !o)}
        className={pillClass(!!selected)}
      >
        <span className="max-w-[180px] truncate">{selected ? selected.label : label}</span>
        <img
          alt=""
          src={caretDown}
          className={`size-3.5 transition-transform ${selected ? "invert" : ""} ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <>
          {/* Escritorio: lista bajo la píldora. */}
          <div className="absolute left-0 top-[calc(100%+6px)] z-30 hidden md:block">
            <Options {...listProps} className="max-h-72 min-w-[220px] rounded-xl border border-border-light shadow-lg" />
          </div>
          {/* Celular: hoja inferior en body. En la fila con scroll horizontal la lista
              quedaba recortada (overflow-x-auto) y no se veía. */}
          {createPortal(
            <div ref={sheetRef} className="fixed inset-0 z-[100] md:hidden">
              <button
                type="button"
                aria-label="Cerrar"
                tabIndex={-1}
                onClick={() => setOpen(false)}
                className="absolute inset-0 bg-black/40"
              />
              <div className="absolute inset-x-0 bottom-0 flex max-h-[75vh] flex-col rounded-t-2xl bg-surface-light pb-[env(safe-area-inset-bottom)] shadow-lg">
                <div className="flex items-center justify-between border-b border-border-light px-5 py-4">
                  <p className="text-[17px] font-bold text-text-primary">{label}</p>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded-lg px-2 py-1 text-label-s text-text-secondary hover:bg-bg-light"
                  >
                    Cerrar
                  </button>
                </div>
                <Options {...listProps} id={undefined} className="overflow-auto px-3 py-2" />
              </div>
            </div>,
            document.body,
          )}
        </>
      )}
    </div>
  );
};

/** Opciones del filtro ("Todos" + cada opción): la misma lista en escritorio y celular. */
const Options = ({
  id,
  label,
  allLabel,
  options,
  value,
  selected,
  pick,
  className,
}: {
  id?: string;
  label: string;
  allLabel: string;
  options: FilterOption[];
  value?: string;
  selected: boolean;
  pick: (v: string | undefined) => void;
  className: string;
}) => (
  <ul id={id} role="listbox" aria-label={label} className={`bg-surface-light p-1.5 ${className}`}>
    <li>
      <button
        type="button"
        role="option"
        aria-selected={!selected}
        onClick={() => pick(undefined)}
        className="w-full rounded-lg px-3 py-2.5 text-left text-label-s text-text-secondary hover:bg-bg-light md:py-2"
      >
        {allLabel}
      </button>
    </li>
    {options.map(o => (
      <li key={o.value}>
        <button
          type="button"
          role="option"
          aria-selected={o.value === value}
          onClick={() => pick(o.value)}
          className={`w-full rounded-lg px-3 py-2.5 text-left text-label-s hover:bg-bg-light md:py-2 ${
            o.value === value ? "bg-bg-light font-semibold text-text-primary" : "text-text-primary"
          }`}
        >
          {o.label}
        </button>
      </li>
    ))}
    {options.length === 0 && <li className="px-3 py-2 text-caption text-text-tertiary">Sin opciones disponibles</li>}
  </ul>
);
