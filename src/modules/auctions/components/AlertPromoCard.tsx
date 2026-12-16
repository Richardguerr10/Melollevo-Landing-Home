import whatsappIcon from "@/assets/icons/icon-whatsapp.svg";
import { whatsappUrl } from "@/shared/lib/links";

/**
 * Tarjeta "¿No ves el que buscas?" (noveno puesto de la grilla 121:7552).
 * No hay endpoint de alertas: abre WhatsApp con los filtros activos escritos.
 */
export const AlertPromoCard = ({ message }: { message: string }) => (
  <article className="flex min-h-[474px] flex-col justify-between gap-8 rounded-xl bg-bg-dark px-6 pt-6 pb-7">
    <div className="flex flex-col items-start gap-3">
      <span className="rounded-full bg-info-teal px-2.5 py-1 text-[13px] font-medium leading-[18px] text-info-teal-ink">
        Alertas por WhatsApp
      </span>
      <h3 className="font-display text-[40px] leading-[40px] tracking-[0.3px] text-text-on-dark">
        ¿No ves el que buscas?
      </h3>
      <p className="text-sm leading-[21px] text-text-on-dark-muted">
        Guarda estos filtros y te escribimos apenas entre un vehículo así a subasta. Cada semana llegan nuevos lotes
        de bancos y flotas.
      </p>
    </div>
    <div className="flex flex-col items-start gap-3">
      <a
        href={whatsappUrl(message)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-lg bg-whatsapp px-[22px] py-3 text-[14px] font-semibold leading-5 whitespace-nowrap text-text-primary transition-[filter] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp"
      >
        <img alt="" src={whatsappIcon} className="size-5 brightness-0" />
        Crear alerta por WhatsApp
      </a>
      <p className="text-caption text-text-on-dark-muted">Sin registro. La desactivas cuando quieras.</p>
    </div>
  </article>
);
