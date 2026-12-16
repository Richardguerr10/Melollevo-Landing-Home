import asisya from "@/assets/partners/asisya.webp";
import bellpi from "@/assets/partners/bellpi.webp";
import carfiao from "@/assets/partners/carfiao.webp";
import casatoro from "@/assets/partners/casatoro.webp";
import datacarro from "@/assets/partners/datacarro.webp";
import finanzauto from "@/assets/partners/finanzauto.webp";
import motorsya from "@/assets/partners/motorsya.webp";
import equirent from "@/assets/partners/equirent.webp";
import finandina from "@/assets/partners/finandina.webp";
import simon from "@/assets/partners/simon.webp";
import vanti from "@/assets/partners/vanti.webp";
import type { CompanyEntry } from "@/shared/api/types/api";

/** Empresa de "En alianza con", lista para pintar. */
export interface Partner {
  /** Clave normalizada de la empresa (la misma del backend). */
  key: string;
  name: string;
  /** null: no hay logo configurado; se muestra el nombre. */
  logo: string | null;
  /** true: el logo es claro y va directo sobre el fondo oscuro de la tarjeta; false: se pinta sobre un recuadro blanco. Los incluidos son versiones blancas sin fondo. */
  onDark: boolean;
}

/** Misma normalización que company_key() del backend: mayúsculas, sin espacios a los lados ni tildes. */
export const companyKey = (name: string) => name.trim().toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/**
 * Logos incluidos en la landing, por clave de empresa. Es el respaldo: el logo
 * que se configure en tbl_companies.logo_url tiene prioridad.
 */
const BUNDLED: Record<string, { name: string; logo: string; onDark: boolean }> = {
  EQUIRENT: { name: "Equirent", logo: equirent, onDark: true },
  FINANDINA: { name: "Banco Finandina", logo: finandina, onDark: true },
  FINANZAUTO: { name: "Finanzauto", logo: finanzauto, onDark: true },
  ASISYA: { name: "Asisya", logo: asisya, onDark: true },
  CARFIAO: { name: "Carfiao", logo: carfiao, onDark: true },
  CASATORO: { name: "Casatoro", logo: casatoro, onDark: true },
  DATACARRO: { name: "Datacarro", logo: datacarro, onDark: true },
  SIMON: { name: "Simón", logo: simon, onDark: true },
  BELLPI: { name: "Bellpi", logo: bellpi, onDark: true },
  MOTORSYA: { name: "MotorsYa", logo: motorsya, onDark: true },
  VANTI: { name: "Vanti", logo: vanti, onDark: true },
};

const titleCase = (s: string) => s.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());

/** Empresa del backend → aliado: logo de BD, si no el incluido, si no solo el nombre. */
export const partnerFromCompany = (company: Pick<CompanyEntry, "key" | "name" | "logo_url">): Partner => {
  const bundled = BUNDLED[company.key];
  if (company.logo_url) {
    return { key: company.key, name: bundled?.name ?? titleCase(company.name), logo: company.logo_url, onDark: true };
  }
  return {
    key: company.key,
    name: bundled?.name ?? titleCase(company.name),
    logo: bundled?.logo ?? null,
    onDark: bundled?.onDark ?? false,
  };
};

/**
 * Respaldo para eventos sin datos de empresa (subastas por lotes, o mientras
 * carga el resumen): busca una empresa conocida en el nombre del evento.
 */
export const findPartner = (...texts: Array<string | null | undefined>): Partner | null => {
  const haystack = companyKey(texts.filter(Boolean).join(" "));
  if (!haystack) return null;
  const key = Object.keys(BUNDLED).find(k => haystack.includes(k));
  return key ? partnerFromCompany({ key, name: key, logo_url: null }) : null;
};
