import type { Partner } from "@/shared/lib/partners";

/** Logo del aliado o, si no tiene logo configurado, su nombre. */
export const PartnerLogo = ({ partner, className = "" }: { partner: Partner; className?: string }) => (
  <div
    className={`flex items-center justify-center ${partner.logo && !partner.onDark ? "rounded bg-white px-2 py-1" : ""} ${className}`}
  >
    {partner.logo ? (
      <img alt={partner.name} src={partner.logo} className="max-h-full max-w-full object-contain" />
    ) : (
      <span className="truncate font-display text-xl leading-none tracking-[0.3px] text-white">{partner.name}</span>
    )}
  </div>
);
