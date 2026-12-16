import bannerImage from "@/assets/images/subastas-banner.webp";
import { formatCount } from "@/shared/lib/format";
import { linkHandler, pageUrl } from "@/shared/lib/router";

const Stat = ({ value, label, accent = false }: { value: number | null; label: string; accent?: boolean }) => (
  <div className="flex flex-col gap-0.5 rounded-xl border border-border-dark bg-surface-dark-1 px-4 py-3 whitespace-nowrap">
    <p className={`text-[26px] font-bold leading-[34px] tabular-nums ${accent ? "text-[#ff6b74]" : "text-text-on-dark"}`}>
      {value === null ? "–" : formatCount(value)}
    </p>
    <p className="text-caption text-text-on-dark-muted">{label}</p>
  </div>
);

/**
 * "Banner · eventos activos" (118:138): foto oscurecida, migas, título e indicadores.
 * `published`: total de /vehicles/online sin filtros. `liveNow`: vehículos de los
 * eventos de vehículos que están en línea ahora (suma de vehicles_count).
 */
export const ListingBanner = ({ published, liveNow }: { published: number | null; liveNow: number | null }) => (
  <section className="relative isolate overflow-hidden px-5 pt-7 pb-8 md:px-[104px]">
    <div aria-hidden className="absolute inset-0 -z-10">
      <img alt="" src={bannerImage} className="size-full object-cover" />
      <div className="absolute inset-0 bg-[#000000cc]" />
    </div>
    <div className="mx-auto flex max-w-[1232px] flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-col gap-2.5">
        <nav aria-label="Migas de pan" className="text-[13px] text-text-on-dark-muted">
          <a href={pageUrl("home")} onClick={linkHandler(pageUrl("home"))} className="hover:text-text-on-dark">
            Inicio
          </a>{" "}
          / <span aria-current="page">Subastas</span>
        </nav>
        <h1 className="font-display text-[44px] leading-[44px] tracking-[0.5px] text-text-on-dark md:text-[60px] md:leading-[57px]">
          Todos los vehículos <span className="text-info-teal">en subasta</span>
        </h1>
        <p className="max-w-[560px] text-[15px] leading-[22px] text-text-on-dark-muted">
          Mira fotos, precio base y tiempo restante sin registrarte. Filtra, guarda tus favoritos y puja desde
          cualquier dispositivo.
        </p>
      </div>
      <div className="flex gap-2.5">
        <Stat value={published} label="vehículos publicados" />
        <Stat value={liveNow} label="en subasta ahora" accent />
      </div>
    </div>
  </section>
);
