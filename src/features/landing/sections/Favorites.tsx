import { useMemo, useState } from "react";

import heartIcon from "@/assets/icons/icon-heart.svg";
import { Reveal, TitleAccent } from "@/components/ui/Reveal";
import { useSession } from "@/context/SessionContext";
import { rememberRedirect, routes } from "@/lib/links";

import { CardSkeleton, VehicleCard } from "../components/CatalogCards";
import { useFavorites } from "../hooks/useFavorites";
import { useFavoriteVehicles } from "../hooks/useFavoriteVehicles";
import type { LandingEvent } from "../model";

/** Cuántas tarjetas se ven antes de "Ver todos mis favoritos". */
const COLLAPSED = 4;

/**
 * "Mis favoritos": los vehículos marcados con el corazón que siguen en subasta.
 * Solo aparece si hay favoritos. Con sesión vienen del backend (/favorites);
 * sin sesión, de este navegador.
 */
export const Favorites = ({ events }: { events: LandingEvent[] }) => {
  const { vehicleIds } = useFavorites();
  const { isAuthenticated } = useSession();
  const { vehicles, unavailable, loading } = useFavoriteVehicles(vehicleIds);
  const [expanded, setExpanded] = useState(false);

  const guaranteeByAuction = useMemo(
    () => new Map(events.filter(e => e.kind === "vehicles").map(e => [e.id, e.hasGuarantee])),
    [events],
  );

  if (vehicleIds.length === 0) return null;

  const visible = expanded ? vehicles : vehicles.slice(0, COLLAPSED);

  return (
    <section id="favoritos" className="scroll-mt-20 bg-surface-light px-5 py-14 md:px-[104px]">
      <div className="mx-auto flex max-w-[1232px] flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Reveal className="flex flex-col gap-1.5">
            <p className="flex items-center gap-1.5 text-overline text-action-primary">
              <img alt="" src={heartIcon} className="size-3.5" />
              Guardados por ti
            </p>
            <h2 className="font-display text-[32px] leading-[34px] tracking-[0.3px] text-black">Mis favoritos</h2>
            <TitleAccent />
            <p className="text-base text-text-tertiary">
              {loading
                ? "Cargando tus favoritos…"
                : vehicles.length === 1
                  ? "1 vehículo que guardaste sigue en subasta"
                  : `${vehicles.length} vehículos que guardaste siguen en subasta`}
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
            {Array.from({ length: Math.min(vehicleIds.length, COLLAPSED) }, (_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : vehicles.length === 0 ? (
          <div className="flex min-h-32 items-center justify-center rounded-xl border border-dashed border-border-light bg-bg-light px-6 text-center text-text-secondary">
            Tus favoritos ya no están en subasta. Marca otros con el corazón en el catálogo.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {visible.map((vehicle, i) => (
              <Reveal
                key={vehicle.vehicleId}
                variant="scale"
                delay={(i % COLLAPSED) * 90}
                className="flex [&>*]:flex-1"
              >
                <VehicleCard
                  vehicle={vehicle}
                  hasGuarantee={!!(vehicle.auction_id && guaranteeByAuction.get(vehicle.auction_id))}
                />
              </Reveal>
            ))}
          </div>
        )}

        {vehicles.length > COLLAPSED && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setExpanded(e => !e)}
              className="rounded-lg border-[1.5px] border-text-primary px-6 py-3 text-label-m text-text-primary transition duration-200 hover:bg-text-primary hover:text-surface-light active:scale-[0.97] motion-safe:hover:-translate-y-0.5"
            >
              {expanded ? "Ver menos" : `Ver todos mis favoritos (${vehicles.length})`}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
