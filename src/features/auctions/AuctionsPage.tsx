import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/Button";
import { CardSkeleton, VehicleCard } from "@/features/landing/components/CatalogCards";
import { useActiveEvents } from "@/features/landing/hooks/useActiveEvents";
import { Footer, WhatsappFab } from "@/features/landing/sections/Footer";
import { Header } from "@/features/landing/sections/Header";
import { subscribe } from "@/lib/router";

import { AlertPromoCard } from "./components/AlertPromoCard";
import { AppliedFilters } from "./components/AppliedFilters";
import { FiltersSidebar } from "./components/FiltersSidebar";
import { ListingBanner } from "./components/ListingBanner";
import {
  alertMessage,
  appliedFilters,
  filtersFromSearch,
  searchFromFilters,
  type SubastasFilters,
  withoutKeys,
} from "./filters";
import {
  LISTING_INITIAL_SIZE,
  LISTING_LOAD_MORE_SIZE,
  useListingOptions,
  usePublishedTotal,
  useVehicleListing,
  vehicleTypeLabel,
} from "./useVehicleListing";

/** Posición de la tarjeta "¿No ves el que buscas?": noveno puesto (tercera fila, tercera columna). */
const PROMO_SLOT = LISTING_INITIAL_SIZE;

/**
 * Filtros en la URL (?q=&tipo=&placa=…): se pueden compartir y sobreviven a
 * recargar. Se reemplaza la entrada del historial para no llenarlo de pasos.
 */
const useUrlFilters = () => {
  const [filters, setFilters] = useState<SubastasFilters>(() => filtersFromSearch(window.location.search));

  useEffect(() => {
    const { pathname, search, hash } = window.location;
    const next = searchFromFilters(filters, search);
    if (next !== search) window.history.replaceState(window.history.state, "", `${pathname}${next}${hash}`);
  }, [filters]);

  // Atrás/adelante y enlaces internos (p. ej. "Subastas activas" del footer estando aquí).
  useEffect(() => subscribe(() => setFilters(filtersFromSearch(window.location.search))), []);

  return [filters, setFilters] as const;
};

/** Subastas v3.1 / Desktop (112:5295): todos los vehículos en subasta con filtros. */
export const AuctionsPage = () => {
  const [filters, setFilters] = useUrlFilters();
  const { vehicles, total, loading, loadingMore, error, hasMore, loadMore, appearFrom } = useVehicleListing(filters);
  const { options } = useListingOptions();
  const published = usePublishedTotal();
  const { events, loading: eventsLoading, error: eventsError } = useActiveEvents();

  // "En subasta ahora": vehículos de los eventos de vehículos en línea (vehicles_count de /auctions/active).
  const liveNow = useMemo(
    () =>
      eventsLoading || eventsError
        ? null
        : events.filter(e => e.kind === "vehicles" && e.isLive).reduce((sum, e) => sum + e.itemsCount, 0),
    [events, eventsLoading, eventsError],
  );
  const guaranteeByAuction = useMemo(
    () => new Map(events.filter(e => e.kind === "vehicles").map(e => [e.id, e.hasGuarantee])),
    [events],
  );

  const applied = useMemo(() => appliedFilters(filters, vehicleTypeLabel), [filters]);
  const onSearch = useCallback((q: string) => setFilters(f => ({ ...f, q: q || undefined })), [setFilters]);

  const promo = <AlertPromoCard key="promo" message={alertMessage(applied)} />;

  const cards: ReactNode[] = vehicles.map((v, i) => (
    <Appear key={v.vehicleId} delay={Math.max(0, i - appearFrom) * 60}>
      <VehicleCard vehicle={v} hasGuarantee={!!(v.auction_id && guaranteeByAuction.get(v.auction_id))} />
    </Appear>
  ));
  // La tarjeta de alerta va en el noveno puesto; con menos vehículos, al final.
  if (cards.length >= PROMO_SLOT) cards.splice(PROMO_SLOT, 0, promo);
  else if (!hasMore) cards.push(promo);

  return (
    <>
      <Header initialSearch={filters.q} onSearch={onSearch} />
      <main>
        <ListingBanner published={published} liveNow={liveNow} />
        <div className="mx-auto grid max-w-[1440px] gap-6 px-5 pt-8 pb-20 md:px-[104px] md:pt-[52px] md:pb-[130px] lg:grid-cols-[312px_minmax(0,1fr)]">
          <FiltersSidebar
            filters={filters}
            onChange={setFilters}
            options={options}
            total={total}
            loading={loading}
            appliedCount={applied.length}
          />
          <div className="flex min-w-0 flex-col gap-4">
            <AppliedFilters
              filters={applied}
              onRemove={f => setFilters(prev => withoutKeys(prev, f.keys))}
              onClear={() => setFilters({})}
            />
            {error ? (
              <Grid>
                <EmptyState text={error} />
                {promo}
              </Grid>
            ) : loading ? (
              <Grid>
                {Array.from({ length: PROMO_SLOT }, (_, i) => (
                  <CardSkeleton key={i} />
                ))}
                {promo}
              </Grid>
            ) : vehicles.length === 0 ? (
              <Grid>
                <EmptyState
                  text={
                    applied.length
                      ? "No encontramos vehículos con estos filtros. Prueba quitando alguno o crea una alerta."
                      : "No hay vehículos publicados en este momento. Vuelve pronto o crea una alerta."
                  }
                />
                {promo}
              </Grid>
            ) : (
              <>
                <Grid>
                  {cards}
                  {loadingMore &&
                    Array.from({ length: Math.min(LISTING_LOAD_MORE_SIZE, total - vehicles.length) }, (_, i) => (
                      <CardSkeleton key={`s${i}`} />
                    ))}
                </Grid>
                {hasMore && (
                  <div className="flex justify-center pt-4">
                    <Button
                      variant="secondary"
                      onClick={() => void loadMore()}
                      disabled={loadingMore}
                      aria-busy={loadingMore}
                      icon={
                        loadingMore ? (
                          <span
                            aria-hidden
                            className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
                          />
                        ) : undefined
                      }
                    >
                      {loadingMore ? "Cargando vehículos…" : "Cargar más vehículos"}
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>
      <Footer />
      <WhatsappFab />
    </>
  );
};

const Grid = ({ children }: { children: ReactNode }) => (
  <div className="grid grid-cols-1 gap-[22px] sm:grid-cols-2 xl:grid-cols-3">{children}</div>
);

/** Tarjeta que entra con un leve desplazamiento hacia arriba (sin animación si el usuario la reduce). */
const Appear = ({ delay, children }: { delay: number; children: ReactNode }) => (
  <div className="flex motion-safe:animate-card-in [&>*]:flex-1" style={{ animationDelay: `${delay}ms` }}>
    {children}
  </div>
);

const EmptyState = ({ text }: { text: string }) => (
  <div className="flex min-h-48 items-center justify-center rounded-xl border border-dashed border-border-light bg-surface-light px-6 text-center text-text-secondary sm:col-span-2 xl:col-span-2">
    {text}
  </div>
);
