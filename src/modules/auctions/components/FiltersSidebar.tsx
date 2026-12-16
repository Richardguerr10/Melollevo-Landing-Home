import { type ReactNode, useEffect, useId, useState } from "react";

import caretDownIcon from "@/assets/icons/icon-caret-down.svg";
import checkIcon from "@/assets/icons/icon-check.svg";
import searchIcon from "@/assets/icons/icon-magnifying-glass.svg";
import { Button } from "@/shared/ui/Button";
import { formatCount, plural } from "@/shared/lib/format";

import { type FilterKey, KM_PRESETS, PRICE_PRESETS, type SubastasFilters, withoutKeys } from "../filters";
import { type ListingOptions, vehicleTypeLabel } from "../hooks/useVehicleListing";

/* ---------- piezas ---------- */

const Caret = ({ open }: { open: boolean }) => (
  <img
    alt=""
    src={caretDownIcon}
    width={14}
    height={14}
    className={`shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
  />
);

/** Grupo plegable del panel: encabezado blanco, contenido sobre gris claro. */
const Group = ({
  title,
  active = 0,
  defaultOpen = false,
  pending,
  children,
}: {
  title: string;
  /** Filtros activos del grupo (globo negro del encabezado). */
  active?: number;
  defaultOpen?: boolean;
  /** Grupo sin soporte del backend: se muestra deshabilitado con esta nota. */
  pending?: string;
  children?: ReactNode;
}) => {
  const [open, setOpen] = useState(defaultOpen || active > 0);
  const bodyId = useId();
  if (pending) {
    return (
      <div className="border-t border-border-light" title={pending}>
        <div className="flex h-12 items-center justify-between gap-3 bg-surface-light pr-[26px] pl-[46px] text-base text-text-tertiary">
          <span>{title}</span>
          <span className="rounded-full bg-surface-light-2 px-2 py-0.5 text-[11px] font-medium">Próximamente</span>
        </div>
      </div>
    );
  }
  const shown = open;
  return (
    <div className="border-t border-border-light">
      <button
        type="button"
        aria-expanded={shown}
        aria-controls={bodyId}
        onClick={() => setOpen(o => !o)}
        className="flex h-12 w-full items-center justify-between gap-3 bg-surface-light pr-[26px] pl-[46px] text-left text-base text-text-primary hover:bg-surface-light-2/60"
      >
        <span>{title}</span>
        <span className="flex items-center gap-3">
          {active > 0 && (
            <span className="flex size-[22px] items-center justify-center rounded-full bg-bg-dark text-xs font-semibold text-surface-light">
              {active}
            </span>
          )}
          <Caret open={shown} />
        </span>
      </button>
      {shown && (
        <div id={bodyId} className="flex flex-col gap-3 bg-bg-light px-[18px] pt-3.5 pb-[18px]">
          {children}
        </div>
      )}
    </div>
  );
};

const chipClass = (selected: boolean) =>
  `inline-flex items-center gap-1.5 rounded-full border px-3.5 py-[7px] text-[13px] font-medium transition-colors ${
    selected
      ? "border-bg-dark bg-bg-dark text-surface-light"
      : "border-border-light bg-surface-light text-text-primary hover:border-text-secondary"
  }`;

/** Opciones de selección única en chips; un segundo clic la quita. */
const Chips = ({
  options,
  value,
  onChange,
  label = v => v,
}: {
  options: string[];
  value?: string;
  onChange: (value: string | undefined) => void;
  label?: (value: string) => string;
}) => {
  if (!options.length) return <Empty />;
  const selected = value?.toLowerCase();
  return (
    <div className="flex max-h-60 flex-wrap gap-2 overflow-y-auto">
      {options.map(o => {
        const on = o.toLowerCase() === selected;
        return (
          <button key={o} type="button" aria-pressed={on} onClick={() => onChange(on ? undefined : o)} className={chipClass(on)}>
            {label(o)}
          </button>
        );
      })}
    </div>
  );
};

const Empty = () => <p className="text-caption text-text-tertiary">Sin opciones por ahora.</p>;

const fieldClass =
  "h-11 w-full min-w-0 rounded-full border border-border-light bg-surface-light px-4 text-[13px] text-text-primary placeholder:text-text-tertiary focus:border-text-secondary focus:outline-none";

/** Campo numérico que aplica el valor al salir o con Enter (no consulta en cada tecla). */
const NumberField = ({
  value,
  placeholder,
  onCommit,
}: {
  value?: number;
  placeholder: string;
  onCommit: (value: number | undefined) => void;
}) => {
  const [text, setText] = useState(value === undefined ? "" : formatCount(value));
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    setText(value === undefined ? "" : formatCount(value));
  }
  const commit = () => {
    const digits = text.replace(/\D/g, "");
    const next = digits ? Number(digits) : undefined;
    if (next !== value) onCommit(next);
    else setText(value === undefined ? "" : formatCount(value));
  };
  return (
    <input
      inputMode="numeric"
      aria-label={placeholder}
      placeholder={placeholder}
      value={text}
      onChange={e => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={e => e.key === "Enter" && commit()}
      className={fieldClass}
    />
  );
};

const Dash = () => <span className="shrink-0 text-text-tertiary">–</span>;

const Checkbox = ({ checked, label, onChange }: { checked: boolean; label: string; onChange: () => void }) => (
  <label className="flex cursor-pointer items-center gap-2.5 text-[15px] text-text-primary">
    <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
    <span
      aria-hidden
      className={`flex size-[18px] shrink-0 items-center justify-center rounded-[4px] border peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 ${
        checked ? "border-bg-dark bg-bg-dark" : "border-[#b8b8b8] bg-surface-light"
      }`}
    >
      {checked && <img alt="" src={checkIcon} className="size-3 brightness-0 invert" />}
    </span>
    {label}
  </label>
);

const YearSelect = ({
  value,
  placeholder,
  years,
  onChange,
}: {
  value?: number;
  placeholder: string;
  years: number[];
  onChange: (value: number | undefined) => void;
}) => (
  <div className="relative w-full min-w-0">
    <select
      aria-label={placeholder}
      value={value ?? ""}
      onChange={e => onChange(e.target.value ? Number(e.target.value) : undefined)}
      className={`${fieldClass} appearance-none pr-9 ${value === undefined ? "text-text-tertiary" : ""}`}
    >
      <option value="">{placeholder}</option>
      {years.map(y => (
        <option key={y} value={y}>
          {y}
        </option>
      ))}
    </select>
    <img
      alt=""
      src={caretDownIcon}
      width={14}
      height={14}
      className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2"
    />
  </div>
);

/** Buscador del panel: consulta al backend 350 ms después de dejar de escribir. */
const SearchBox = ({ value, onChange }: { value?: string; onChange: (value: string | undefined) => void }) => {
  const [text, setText] = useState(value ?? "");
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    if ((value ?? "") !== text.trim()) setText(value ?? "");
  }
  useEffect(() => {
    const next = text.trim() || undefined;
    if (next === (value?.trim() || undefined)) return;
    const t = setTimeout(() => onChange(next), 350);
    return () => clearTimeout(t);
  }, [text, value, onChange]);
  return (
    <label className="relative block">
      <span className="sr-only">Buscar por marca, modelo o versión</span>
      <img
        alt=""
        src={searchIcon}
        width={18}
        height={18}
        className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2"
      />
      <input
        type="search"
        value={text}
        maxLength={60}
        onChange={e => setText(e.target.value)}
        placeholder="Marca, modelo o versión"
        className={`${fieldClass} pl-10 text-sm`}
      />
    </label>
  );
};

/* ---------- panel ---------- */

/** Cuántos chips de año se muestran (los más recientes); el resto, con Desde / Hasta. */
const YEAR_CHIPS = 6;

/**
 * "Filtros" (121:7337). Cada grupo consulta al backend con un solo valor.
 * "Servicio" queda deshabilitado: PENDIENTE BACKEND (ver filters.ts).
 * Sin conteos por opción: el backend no los devuelve.
 */
export const FiltersSidebar = ({
  filters,
  onChange,
  options,
  total,
  loading,
  appliedCount,
}: {
  filters: SubastasFilters;
  onChange: (next: SubastasFilters) => void;
  options: ListingOptions;
  total: number;
  loading: boolean;
  appliedCount: number;
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const set = (patch: Partial<SubastasFilters>) => {
    const next = { ...filters, ...patch };
    const cleared = (Object.keys(patch) as FilterKey[]).filter(k => patch[k] === undefined);
    onChange(withoutKeys(next, cleared));
  };

  const { yearFrom, yearTo, kmMin, kmMax, priceMin, priceMax } = filters;
  const priceActive = priceMin !== undefined || priceMax !== undefined;
  const singleYear = yearFrom !== undefined && yearFrom === yearTo ? yearFrom : undefined;
  const yearChips = options.years.slice(0, YEAR_CHIPS).sort((a, b) => a - b);
  const kmActive = kmMin !== undefined || kmMax !== undefined;
  const yearActive = yearFrom !== undefined || yearTo !== undefined;

  return (
    <aside
      aria-label="Filtros"
      className="self-start overflow-hidden rounded-2xl border border-border-light bg-surface-light"
    >
      <div className="flex flex-col gap-4 p-[18px]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col" aria-live="polite">
            <p className="text-[17px] font-bold leading-6 text-text-primary">
              {loading ? "Buscando…" : `${formatCount(total)} ${plural(total, "vehículo", "vehículos")}`}
            </p>
            <p className="text-caption text-text-secondary">
              {appliedCount
                ? `${appliedCount} ${plural(appliedCount, "filtro aplicado", "filtros aplicados")}`
                : "Sin filtros"}
            </p>
          </div>
          <Button variant="secondary" disabled={!appliedCount} onClick={() => onChange({})}>
            Borrar filtros
          </Button>
        </div>
        <SearchBox value={filters.q} onChange={q => set({ q })} />
        <button
          type="button"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(o => !o)}
          className="flex items-center justify-between rounded-lg border border-border-light px-4 py-3 text-label-m lg:hidden"
        >
          {mobileOpen ? "Ocultar filtros" : "Ver todos los filtros"}
          <Caret open={mobileOpen} />
        </button>
      </div>

      <div className={`${mobileOpen ? "block" : "hidden"} lg:block`}>
        <Group title="Tipo de vehículo" defaultOpen active={filters.type ? 1 : 0}>
          <Chips
            options={options.vehicleTypes}
            value={filters.type}
            label={vehicleTypeLabel}
            onChange={type => set({ type })}
          />
        </Group>

        <Group title="Precio base" active={priceActive ? 1 : 0}>
          <div className="flex flex-col gap-3">
            {PRICE_PRESETS.map(p => {
              const on = priceMin === p.min && priceMax === p.max;
              return (
                <Checkbox
                  key={p.label}
                  label={p.label}
                  checked={on}
                  onChange={() =>
                    set(on ? { priceMin: undefined, priceMax: undefined } : { priceMin: p.min, priceMax: p.max })
                  }
                />
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <NumberField placeholder="Mínimo" value={priceMin} onCommit={v => set({ priceMin: v })} />
            <Dash />
            <NumberField placeholder="Máximo" value={priceMax} onCommit={v => set({ priceMax: v })} />
          </div>
        </Group>

        <Group title="Modelo" defaultOpen active={yearActive ? 1 : 0}>
          {options.years.length ? (
            <>
              <div className="flex items-center gap-2">
                <YearSelect
                  placeholder="Desde"
                  value={yearFrom}
                  years={options.years.filter(y => yearTo === undefined || y <= yearTo)}
                  onChange={v => set({ yearFrom: v })}
                />
                <Dash />
                <YearSelect
                  placeholder="Hasta"
                  value={yearTo}
                  years={options.years.filter(y => yearFrom === undefined || y >= yearFrom)}
                  onChange={v => set({ yearTo: v })}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {yearChips.map(y => {
                  const on = singleYear === y;
                  return (
                    <button
                      key={y}
                      type="button"
                      aria-pressed={on}
                      onClick={() => set(on ? { yearFrom: undefined, yearTo: undefined } : { yearFrom: y, yearTo: y })}
                      className={chipClass(on)}
                    >
                      {y}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <Empty />
          )}
        </Group>

        <Group title="Kilometraje" active={kmActive ? 1 : 0}>
          <div className="flex flex-col gap-3">
            {KM_PRESETS.map(p => {
              const on = kmMin === p.min && kmMax === p.max;
              return (
                <Checkbox
                  key={p.label}
                  label={p.label}
                  checked={on}
                  onChange={() => set(on ? { kmMin: undefined, kmMax: undefined } : { kmMin: p.min, kmMax: p.max })}
                />
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <NumberField placeholder="Mínimo" value={kmMin} onCommit={v => set({ kmMin: v })} />
            <Dash />
            <NumberField placeholder="Máximo" value={kmMax} onCommit={v => set({ kmMax: v })} />
          </div>
        </Group>

        <Group title="Marca" active={filters.brand ? 1 : 0}>
          <Chips options={options.brands} value={filters.brand} onChange={brand => set({ brand })} />
        </Group>

        <Group title="Tipo de carrocería" active={filters.body ? 1 : 0}>
          <Chips options={options.bodyTypes} value={filters.body} onChange={body => set({ body })} />
        </Group>

        <Group title="Servicio" pending="Pronto podrás filtrar por tipo de servicio: el servidor aún no lo admite." />

        <Group title="Ciudad de matrícula" active={filters.city ? 1 : 0}>
          <Chips options={options.cities} value={filters.city} onChange={city => set({ city })} />
        </Group>

        <Group title="Transmisión" active={filters.transmission ? 1 : 0}>
          <Chips
            options={options.transmissions}
            value={filters.transmission}
            onChange={transmission => set({ transmission })}
          />
        </Group>

        <Group title="Combustible" active={filters.fuel ? 1 : 0}>
          <Chips options={options.fuels} value={filters.fuel} onChange={fuel => set({ fuel })} />
        </Group>

        <Group title="Tracción" active={filters.traction ? 1 : 0}>
          <Chips options={options.tractions} value={filters.traction} onChange={traction => set({ traction })} />
        </Group>

        <Group title="Placa" defaultOpen active={filters.plate !== undefined ? 1 : 0}>
          <p className="text-caption text-text-secondary">Último dígito de la placa. Útil para planear tu pico y placa.</p>
          <div className="grid grid-cols-[repeat(4,44px)] gap-3.5">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(d => {
              const on = filters.plate === d;
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  aria-label={`Placa terminada en ${d}`}
                  onClick={() => set({ plate: on ? undefined : d })}
                  className={`flex size-11 items-center justify-center rounded-lg border text-base font-semibold transition-colors ${
                    on
                      ? "border-bg-dark bg-bg-dark text-surface-light"
                      : "border-border-light bg-surface-light text-text-primary hover:border-text-secondary"
                  }`}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </Group>
      </div>
    </aside>
  );
};
