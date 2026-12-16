import type { ReactNode } from "react";

import { LineIcon } from "@/shared/ui/LineIcon";
import { useSession } from "@/shared/session/SessionContext";
import { formatPrice } from "@/shared/lib/format";
import type { AuctionInfo, DetailDocument, VehicleSpecs } from "@/shared/api/types/landing";

import { DOCUMENT_KIND_LABEL, specRows } from "../detail";
import { InfoRows, LoginButtons, SectionCard } from "./DetailParts";

/** "FICHA TÉCNICA": tabla de dos columnas y la descripción, si hay. */
export const SpecsCard = ({
  specs,
  description,
  aside,
  caption,
}: {
  specs: VehicleSpecs;
  description?: string | null;
  /** Pestañas de placas del lote, en la cabecera de la tarjeta. */
  aside?: ReactNode;
  /** "Mostrando: …" (lote). */
  caption?: ReactNode;
}) => {
  const rows = specRows(specs);
  return (
    <SectionCard id="specs" icon="list" title="Ficha técnica" aside={aside}>
      {caption && <p className="-mt-2 mb-3 text-[13px] text-text-tertiary">{caption}</p>}
      {rows.length > 0 ? (
        <InfoRows rows={rows} />
      ) : (
        <p className="text-sm text-text-tertiary">Aún no hay datos técnicos publicados.</p>
      )}
      {description?.trim() && (
        <p className="mt-5 text-[15px] leading-6 whitespace-pre-line text-text-secondary">{description.trim()}</p>
      )}
    </SectionCard>
  );
};

/**
 * "DOCUMENTOS". Sin sesión, el banner invita a ingresar; el API decide qué
 * documentos traen URL y cuáles vienen bloqueados.
 */
export const DocumentsCard = ({ documents }: { documents: DetailDocument[] }) => {
  const { isAuthenticated, loading } = useSession();
  return (
    <SectionCard id="documents" icon="file" title="Documentos">
      {!loading && !isAuthenticated && (
        <div className="mb-5 flex flex-col gap-4 rounded-xl bg-bg-dark p-5 text-white md:flex-row md:items-center md:justify-between">
          <div className="flex gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/10">
              <LineIcon name="lock" size={20} />
            </span>
            <div>
              <p className="text-[15px] font-semibold">Inicia sesión para ver todos los documentos</p>
              <p className="text-[13px] text-text-on-dark-muted">Podrás visualizarlos sin costo y sin pujar.</p>
            </div>
          </div>
          <LoginButtons dark className="shrink-0" />
        </div>
      )}
      {documents.length === 0 ? (
        <p className="text-sm text-text-tertiary">Aún no hay documentos publicados.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border-light">
          {documents.map((doc, i) => (
            <li key={`${doc.name}-${i}`} className="flex items-center gap-3 py-3.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-light-2 text-action-primary">
                <LineIcon name="file" size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold text-text-primary">{doc.name}</p>
                <p className="text-caption text-text-tertiary">{DOCUMENT_KIND_LABEL[doc.kind] ?? "Documento"} · PDF</p>
              </div>
              {doc.url && !doc.locked ? (
                <a
                  href={doc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group/doc inline-flex shrink-0 items-center gap-1 text-[14px] font-semibold text-action-primary hover:underline"
                >
                  Ver documento
                  <LineIcon name="arrowRight" size={16} className="transition-transform group-hover/doc:translate-x-0.5" />
                </a>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-text-tertiary">
                  <LineIcon name="lock" size={15} />
                  Bloqueado
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
};

/** "CONDICIONES DE LA SUBASTA": solo datos que trae el API. */
export const ConditionsCard = ({
  auction,
  basePrice,
  basePriceLabel = "Precio base",
  extraRows = [],
}: {
  auction: AuctionInfo;
  basePrice: number;
  basePriceLabel?: string;
  extraRows?: [string, ReactNode][];
}) => {
  const rows: [string, ReactNode][] = [
    [basePriceLabel, formatPrice(basePrice)],
    ...extraRows,
    ["Incremento mínimo por puja", formatPrice(auction.bid_increment)],
  ];
  if (auction.has_guarantee) {
    rows.push(["Garantía de seriedad", auction.guarantee_amount ? formatPrice(auction.guarantee_amount) : "Requerida"]);
  }
  rows.push(["Pago del saldo", "PSE"]);
  return (
    <SectionCard id="conditions" icon="scale" title="Condiciones de la subasta">
      <InfoRows rows={rows} columns={1} />
      {auction.policy_url && (
        <a
          href={auction.policy_url}
          target="_blank"
          rel="noopener noreferrer"
          className="group/link mt-4 inline-flex items-center gap-1 text-[14px] font-semibold text-action-primary hover:underline"
        >
          Leer bases completas de la subasta #{auction.id}
          <LineIcon name="arrowRight" size={16} className="transition-transform group-hover/link:translate-x-0.5" />
        </a>
      )}
    </SectionCard>
  );
};
