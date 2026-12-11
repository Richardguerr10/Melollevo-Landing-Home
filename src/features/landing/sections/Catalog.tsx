import { forwardRef, useMemo } from "react";

import arrowRight from "@/assets/icons/icon-arrow-right-dark.svg";
import { FilterDropdown } from "@/components/ui/FilterDropdown";
import { formatCount } from "@/lib/format";
import { Reveal, TitleAccent } from "@/components/ui/Reveal";

import { CardSkeleton, LotCard, VehicleCard } from "../components/CatalogCards";
import { CATALOG_LOAD_MORE_SIZE, useCatalog, useFilterOptions } from "../hooks/useCatalog";
import { type CatalogFilters, type LandingEvent } from "../model";

/** Catálogo "Vehículos y lotes disponibles" (107:3553). */
export const Catalog = forwardRef<
  HTMLElement,
  {
    filters: CatalogFilters;
    onChange: (filters: CatalogFilters) => void;
    events: LandingEvent[];
  }
>(({ filters, onChange, events }, ref) => {
  const { items, total, loading, loadingMore, error, hasMore, loadMore, appearFrom } = useCatalog(filters);
  const { brands, vehicleTypes, companies } = useFilterOptions(
    filters.mode === "vehicles" ? filters.eventId : undefined,
  );

  const guaranteeByAuction = useMemo(
    () => new Map(events.filter(e => e.kind === "vehicles").map(e => [e.id, e.hasGuarantee])),
    [events],
  );

  const modeEvents = events.filter(e => e.kind === filters.mode);
  const eventOptions = modeEvents.map(e => ({ value: String(e.id), label: `#${e.id} · ${e.name}` }));

  const isVehicles = filters.mode === "vehicles";
  const hasFilters = !!(
    filters.eventId ||
    filters.brand ||
    filters.vehicleType ||
    filters.company ||
    filters.search ||
    !isVehicles
  );
  const unit = isVehicles ? "vehículos" : "lotes";

  return (
    <section ref={ref} id="catalogo" className="scroll-mt-20 bg-bg-light px-5 pb-12 pt-14 md:px-[104px]">
      <div className="mx-auto flex max-w-[1232px] flex-col gap-8">
        <div className="flex flex-col gap-[26px]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <Reveal className="flex flex-col gap-1.5">
              <h2 className="font-display text-[32px] leading-[34px] tracking-[0.3px] text-black">
                Vehículos y lotes disponibles
              </h2>
              <TitleAccent />
              <p className="text-base text-text-tertiary">Revisa los vehículos en subasta de todos los eventos</p>
            </Reveal>
            {hasFilters && (
              <button
                type="button"
                onClick={() => onChange({ mode: "vehicles" })}
                className="flex items-center gap-1 text-base font-medium text-[#333] hover:underline"
              >
                Ver todos los vehículos
                <img alt="" src={arrowRight} className="size-4" />
              </button>
            )}
          </div>

          <div className="flex flex-col gap-[22px]">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 scrollbar-none md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0">
                  <FilterDropdown
                    label="Marca"
                    value={filters.brand}
                    disabled={!isVehicles}
                    allLabel="Todas las marcas"
                    options={brands}
                    onChange={brand => onChange({ ...filters, brand })}
                  />
                  <FilterDropdown
                    label="Tipo de vehículo"
                    value={filters.vehicleType}
                    disabled={!isVehicles}
                    allLabel="Todos los tipos"
                    options={vehicleTypes}
                    onChange={vehicleType => onChange({ ...filters, vehicleType })}
                  />
                  <FilterDropdown
                    // Por defecto el catálogo muestra vehículos individuales: la píldora lo dice.
                    label="Vehículos individuales"
                    value={isVehicles ? undefined : "lots"}
                    allLabel="Vehículos individuales"
                    options={[{ value: "lots", label: "Lotes en subasta" }]}
                    onChange={v =>
                      onChange({
                        mode: v === "lots" ? "lots" : "vehicles",
                      })
                    }
                  />
                  <FilterDropdown
                    label="En alianza con"
                    value={filters.company}
                    disabled={!isVehicles}
                    allLabel="Todos los aliados"
                    options={companies}
                    onChange={company => onChange({ ...filters, company })}
                  />
                  <FilterDropdown
                    label="Evento"
                    value={filters.eventId ? String(filters.eventId) : undefined}
                    allLabel="Todos los eventos"
                    options={eventOptions}
                    onChange={v => onChange({ ...filters, eventId: v ? Number(v) : undefined })}
                  />
                </div>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={() => onChange({ mode: "vehicles" })}
                    className="text-label-s text-text-secondary underline hover:text-text-primary"
                  >
                    Limpiar filtros
                  </button>
                )}
              </div>
              <p className="px-3.5 text-xs leading-5 text-text-secondary" aria-live="polite">
                {loading
                  ? `Buscando ${unit}…`
                  : filters.search
                    ? `${formatCount(total)} ${total === 1 ? "resultado" : "resultados"} para “${filters.search}”`
                    : `Mostrando ${formatCount(items.length)} de ${formatCount(total)} ${unit}`}
              </p>
            </div>

            {error ? (
              <EmptyState text={error} />
            ) : loading ? (
              <Grid>
                {Array.from({ length: 4 }, (_, i) => (
                  <CardSkeleton key={i} />
                ))}
              </Grid>
            ) : items.length === 0 ? (
              <EmptyState
                text={
                  hasFilters
                    ? `No encontramos ${unit} con estos filtros.`
                    : `No hay ${unit} publicados en este momento. Vuelve pronto o déjanos tu número abajo.`
                }
              />
            ) : (
              <Grid>
                {items.map((item, i) => (
                  // Entrada escalonada solo para el bloque recién cargado (las demás ya montaron).
                  <Appear
                    key={item.kind === "vehicle" ? `v${item.data.vehicleId}` : `l${item.data.lot_id}`}
                    delay={Math.max(0, i - appearFrom) * 60}
                  >
                    {item.kind === "vehicle" ? (
                      <VehicleCard
                        vehicle={item.data}
                        hasGuarantee={!!(item.data.auction_id && guaranteeByAuction.get(item.data.auction_id))}
                      />
                    ) : (
                      <LotCard lot={item.data} />
                    )}
                  </Appear>
                ))}
                {loadingMore &&
                  Array.from({ length: Math.min(CATALOG_LOAD_MORE_SIZE, total - items.length) }, (_, i) => (
                    <CardSkeleton key={`s${i}`} />
                  ))}
              </Grid>
            )}
          </div>
        </div>

        {!loading && !error && items.length > 0 && (
          <LoadMore
            shown={items.length}
            total={total}
            unit={unit}
            hasMore={hasMore}
            loading={loadingMore}
            onClick={() => void loadMore()}
          />
        )}
      </div>
    </section>
  );
});
Catalog.displayName = "Catalog";

/** Tarjeta que entra con un leve desplazamiento hacia arriba (sin animación si el usuario la reduce). */
const Appear = ({ delay, children }: { delay: number; children: React.ReactNode }) => (
  <div className="flex motion-safe:animate-card-in [&>*]:flex-1" style={{ animationDelay: `${delay}ms` }}>
    {children}
  </div>
);

/**
 * "Cargar más": barra de progreso de lo mostrado, flecha que rebota al pasar el
 * mouse, el botón se hunde al presionar y muestra un spinner mientras carga.
 */
const LoadMore = ({
  shown,
  total,
  unit,
  hasMore,
  loading,
  onClick,
}: {
  shown: number;
  total: number;
  unit: string;
  hasMore: boolean;
  loading: boolean;
  onClick: () => void;
}) => {
  const progress = total ? Math.min(100, (shown / total) * 100) : 100;
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex w-full max-w-60 flex-col items-center gap-2">
        <p className="text-xs text-text-secondary">
          Has visto {formatCount(shown)} de {formatCount(total)} {unit}
        </p>
        <div className="h-1 w-full overflow-hidden rounded-full bg-border-light" aria-hidden>
          <div
            className="h-full rounded-full bg-action-primary transition-[width] duration-700 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
      {hasMore && (
        <button
          type="button"
          onClick={onClick}
          disabled={loading}
          aria-busy={loading}
          className="group inline-flex items-center gap-2 rounded-lg border-[1.5px] border-text-primary px-6 py-3 text-label-m text-text-primary transition duration-200 ease-out hover:-translate-y-0.5 hover:bg-text-primary hover:text-surface-light hover:shadow-card active:translate-y-0 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-80 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          {loading ? (
            <>
              <span
                aria-hidden
                className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
              />
              Cargando {unit}…
            </>
          ) : (
            <>
              Cargar más {unit}
              <svg
                aria-hidden
                viewBox="0 0 16 16"
                className="size-4 transition-transform duration-200 group-hover:translate-y-0.5 motion-safe:group-hover:animate-nudge-down"
              >
                <path
                  d="M8 3v9m0 0-4-4m4 4 4-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </>
          )}
        </button>
      )}
    </div>
  );
};

const Grid = ({ children }: { children: React.ReactNode }) => (
  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
);

const EmptyState = ({ text }: { text: string }) => (
  <div className="flex min-h-48 items-center justify-center rounded-xl border border-dashed border-border-light bg-surface-light px-6 text-center text-text-secondary">
    {text}
  </div>
);
