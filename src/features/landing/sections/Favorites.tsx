import { useMemo, useState } from "react";

import heartIcon from "@/assets/icons/icon-heart.svg";
import { Reveal } from "@/components/ui/Reveal";
import { useSession } from "@/context/SessionContext";
import { rememberRedirect, routes } from "@/lib/links";

import { RelatedLotCard } from "@/features/detail/components/Related";
import { fromPublicId } from "@/lib/publicId";

import { CardSkeleton, VehicleCard } from "../components/CatalogCards";
import { useFavorites } from "../hooks/useFavorites";
import { useFavoriteVehicles } from "../hooks/useFavoriteVehicles";
import type { LandingEvent } from "../model";

/** Cuántas tarjetas se ven antes de "Ver todos mis favoritos". */
const COLLAPSED = 4;

/**
 * "Mis favoritos": los vehículos y lotes marcados con el corazón (o "Seguir") que
 * siguen en subasta, del más reciente al más antiguo. Solo aparece si hay favoritos.
 * Los guarda el servicio Go: con sesión, en la cuenta; sin ella, en este navegador.
 */
export const Favorites = ({ events }: { events: LandingEvent[] }) => {
  const { vehicleIds, lots, lotCount, count, loaded } = useFavorites();
  const { isAuthenticated } = useSession();
  const { vehicles, unavailable: vehiclesGone, loading: vehiclesLoading } = useFavoriteVehicles(vehicleIds);
  const loading = vehiclesLoading || !loaded;
  const unavailable = vehiclesGone + Math.max(lotCount - lots.length, 0);
  const [expanded, setExpanded] = useState(false);

  const guaranteeByAuction = useMemo(
    () => new Map(events.filter(e => e.kind === "vehicles").map(e => [e.id, e.hasGuarantee])),
    [events],
  );

  if (count === 0) return null;

  // Vehículos y lotes juntos, del más reciente al más antiguo (orden de vehicleIds y lots).
  const cards = [
    ...vehicles.map(v => ({ key: `v${v.vehicleId}`, vehicle: v })),
    ...lots.map(l => ({ key: `l${fromPublicId(l.code) ?? l.code}`, lot: l })),
  ];
  const visible = expanded ? cards : cards.slice(0, COLLAPSED);

  return (
    <section id="favorites" className="scroll-mt-20 bg-surface-light px-5 py-14 md:px-[104px]">
      <div className="mx-auto flex max-w-[1232px] flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Reveal className="flex flex-col gap-1.5">
            <p className="flex items-center gap-1.5 text-overline text-action-primary">
              <img alt="" src={heartIcon} className="size-3.5" />
              Guardados por ti
            </p>
            <h2 className="font-display text-[32px] leading-[34px] tracking-[0.3px] text-black">Mis favoritos</h2>
            <p className="text-base text-text-tertiary">
              {loading
                ? "Cargando tus favoritos…"
                : cards.length === 1
                  ? "1 favorito que guardaste sigue en subasta"
                  : `${cards.length} favoritos que guardaste siguen en subasta`}
              {unavailable > 0 && ` · ${unavailable} ya no ${unavailable === 1 ? "está disponible" : "están disponibles"}`}
            </p>
          </Reveal>
          {!isAuthenticated && (
            <p className="max-w-[360px] text-sm text-text-secondary">
              Están guardados en este navegador.{" "}
              <a
                href={routes.login}
                onClick={() => rememberRedirect("/")}
                className="font-medium text-text-primary underline hover:text-action-primary"
              >
                Inicia sesión
              </a>{" "}
              para tenerlos en tu cuenta.
            </p>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: Math.min(count, COLLAPSED) }, (_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : cards.length === 0 ? (
          <div className="flex min-h-32 items-center justify-center rounded-xl border border-dashed border-border-light bg-bg-light px-6 text-center text-text-secondary">
            Tus favoritos ya no están en subasta. Marca otros con el corazón en el catálogo.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {visible.map((card, i) => (
              <Reveal key={card.key} variant="scale" delay={(i % COLLAPSED) * 90} className="flex [&>*]:flex-1">
                {"vehicle" in card && card.vehicle ? (
                  <VehicleCard
                    vehicle={card.vehicle}
                    hasGuarantee={!!(card.vehicle.auction_id && guaranteeByAuction.get(card.vehicle.auction_id))}
                  />
                ) : "lot" in card && card.lot ? (
                  <RelatedLotCard lot={card.lot} auction={card.lot.auction} />
                ) : null}
              </Reveal>
            ))}
          </div>
        )}

        {cards.length > COLLAPSED && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setExpanded(e => !e)}
              className="rounded-lg border-[1.5px] border-text-primary px-6 py-3 text-label-m text-text-primary transition duration-200 hover:bg-text-primary hover:text-surface-light active:scale-[0.97] motion-safe:hover:-translate-y-0.5"
            >
              {expanded ? "Ver menos" : `Ver todos mis favoritos (${cards.length})`}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
