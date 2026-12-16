import { Reveal } from "@/shared/ui/Reveal";
import { sellUrl } from "@/shared/lib/links";

/** "¿Tu empresa tiene vehículos para vender?" (Vende con nosotros, 138:2731). */
export const SellCta = () => (
  <section aria-labelledby="vender-title" className="bg-bg-light px-5 pb-16 md:px-[104px]">
    <Reveal
      variant="scale"
      className="mx-auto flex max-w-[1232px] flex-col gap-6 rounded-2xl bg-info-teal px-6 py-8 md:flex-row md:items-center md:justify-between md:px-10"
    >
      <div className="flex flex-col gap-1.5">
        <h2 id="vender-title" className="font-display text-[34px] leading-[34px] tracking-[0.3px] text-info-teal-ink">
          ¿Tu empresa tiene vehículos para vender?
        </h2>
        <p className="text-[15px] leading-[22px] text-info-teal-ink">
          Bancos, aseguradoras, leasing y flotas: subastamos tu inventario con alcance nacional y reportes de cada
          subasta.
        </p>
      </div>
      <a
        href={sellUrl()}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex shrink-0 items-center justify-center self-start rounded-lg border-[1.5px] border-info-teal-ink px-5 py-3 text-label-m whitespace-nowrap text-info-teal-ink transition-colors hover:bg-info-teal-ink hover:text-info-teal md:self-auto"
      >
        Quiero vender mis vehículos
      </a>
    </Reveal>
  </section>
);
