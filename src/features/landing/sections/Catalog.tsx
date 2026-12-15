import { forwardRef, useMemo } from "react";

import arrowRight from "@/assets/icons/icon-arrow-right-dark.svg";
import { FilterDropdown } from "@/components/ui/FilterDropdown";
import { Reveal } from "@/components/ui/Reveal";
import { formatCount } from "@/lib/format";
import { linkHandler, pageUrl } from "@/lib/router";

import { CardSkeleton, LotCard, VehicleCard } from "../components/CatalogCards";
import { CATALOG_INITIAL_SIZE, CATALOG_LOAD_MORE_SIZE, useCatalog, useFilterOptions } from "../hooks/useCatalog";
import { type CatalogFilters, type LandingEvent } from "../model";

/** Catálogo "Vehículos y lotes disponibles" (112:4712): cabecera 112:4713, filtros 112:4722, grilla 112:4743. */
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
  // "Tipo de subasta": las categorías de los eventos de vehículos activos (Subasta, Litigio…).
  const categoryOptions = useMemo(() => {
    const seen = new Map<number, string>();
    for (const e of events) {
      if (e.kind === "vehicles" && e.categoryId != null && !seen.has(e.categoryId)) {
        seen.set(e.categoryId, e.categoryName ?? `Categoría ${e.categoryId}`);
      }
    }
    return [...seen].map(([value, label]) => ({ value: String(value), label }));
  }, [events]);

  const isVehicles = filters.mode === "vehicles";
  const hasFilters = !!(
    filters.eventId ||
    filters.brand ||
    filters.vehicleType ||
    filters.company ||
    filters.category ||
    filters.search ||
    !isVehicles
  );
  const unit = isVehicles ? "vehículos" : "lotes";
  const allUrl = pageUrl("auctions");

  return (
    <section ref={ref} id="catalog" className="scroll-mt-20 bg-bg-light px-5 pb-8 pt-[42px] md:px-[104px]">
      <div className="mx-auto flex max-w-[1232px] flex-col gap-8">
        <div className="flex flex-col gap-[26px]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Reveal className="flex flex-col gap-1.5">
              <h2 className="font-display text-[32px] leading-[34px] tracking-[0.3px] text-black">
                Vehículos y lotes disponibles
              </h2>
              <p className="text-base text-text-tertiary">
                Observa todos los vehículos disponibles en subasta y puja por el que te guste.
              </p>
            </Reveal>
            <a
              href={allUrl}
              onClick={linkHandler(allUrl)}
              className="flex items-center gap-1 text-base font-medium text-[#333] hover:underline"
            >
              Ver todos los vehículos
              <img alt="" src={arrowRight} className="size-4" />
            </a>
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
                    // Por defecto el catálogo muestra vehículos individuales; "Lotes" cambia a subastas por lotes.
                    label="Lotes"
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
                    label="Tipo de subasta"
                    value={filters.category ? String(filters.category) : undefined}
                    disabled={!isVehicles}
                    allLabel="Todos los tipos"
                    options={categoryOptions}
                    onChange={v => onChange({ ...filters, category: v ? Number(v) : undefined })}
                  />
                  {/* No está en el diseño: aparece solo cuando "Ir a pujar" filtra por una subasta, para poder quitarla. */}
                  {filters.eventId && (
                    <FilterDropdown
                      label="Subasta"
                      value={String(filters.eventId)}
                      allLabel="Todas las subastas"
                      options={eventOptions}
                      onChange={v => onChange({ ...filters, eventId: v ? Number(v) : undefined })}
                    />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onChange({ mode: "vehicles" })}
                  disabled={!hasFilters}
                  className="text-label-s text-text-secondary underline hover:text-text-primary disabled:cursor-default disabled:hover:text-text-secondary"
                >
                  Limpiar filtros
                </button>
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
                {Array.from({ length: CATALOG_INITIAL_SIZE }, (_, i) => (
                  <CardSkeleton key={i} />
                ))}
              </Grid>
            ) : items.length === 0 ? (
              <EmptyState
                text={
                  hasFilters
                    ? `No encontramos ${unit} con estos filtros.`
                    : `No hay ${unit} publicados en este momento. Vuelve pronto.`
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

        {!loading && !error && hasMore && (
          <LoadMore unit={unit} loading={loadingMore} onClick={() => void loadMore()} />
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

/** "Cargar más vehículos" (112:5011): se hunde al presionar y muestra un spinner mientras carga. */
const LoadMore = ({ unit, loading, onClick }: { unit: string; loading: boolean; onClick: () => void }) => (
  <div className="flex justify-center">
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      aria-busy={loading}
      className="group inline-flex items-center gap-2 rounded-lg border-[1.5px] border-text-primary px-5 py-3 text-label-m text-text-primary transition duration-200 ease-out hover:bg-text-primary hover:text-surface-light active:scale-[0.97] disabled:pointer-events-none disabled:opacity-80 motion-reduce:transition-none"
    >
      {loading && (
        <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
      )}
      {loading ? `Cargando ${unit}…` : `Cargar más ${unit}`}
    </button>
  </div>
);

const Grid = ({ children }: { children: React.ReactNode }) => (
  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
);

const EmptyState = ({ text }: { text: string }) => (
  <div className="flex min-h-48 items-center justify-center rounded-xl border border-dashed border-border-light bg-surface-light px-6 text-center text-text-secondary">
    {text}
  </div>
);
