import facebookIcon from "@/assets/icons/social-facebook.svg";
import instagramIcon from "@/assets/icons/social-instagram.svg";
import linkedinIcon from "@/assets/icons/social-linkedin.svg";
import tiktokIcon from "@/assets/icons/social-tiktok.svg";
import whatsappIcon from "@/assets/icons/icon-whatsapp.svg";
import { LegalDocLink } from "@/shared/ui/LegalDocLink";
import { Logo } from "@/shared/ui/Logo";
import { Reveal } from "@/shared/ui/Reveal";
import { sellUrl, SOCIAL_LINKS, whatsappUrl } from "@/shared/lib/links";
import { linkHandler, pageUrl } from "@/shared/lib/router";
import type { LegalDocType } from "@/shared/api/legalDocs.service";

const YEAR = new Date().getFullYear();

type FooterLink =
  | { label: string; href: string; internal?: boolean; external?: boolean; doc?: never }
  /** Documento legal vigente (tbl_auth_docs), el mismo que abre el front principal. */
  | { label: string; doc: LegalDocType; href?: never; internal?: never; external?: never };

const LINK_CLASS =
  "text-sm whitespace-nowrap text-text-on-dark-muted transition duration-200 hover:text-text-on-dark motion-safe:hover:translate-x-0.5";

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Subastas",
    links: [
      { label: "Subastas activas", href: pageUrl("auctions"), internal: true },
      { label: "Vender vehículos", href: sellUrl(), external: true },
      { label: "Cómo funciona", href: pageUrl("home", undefined, "how-it-works"), internal: true },
    ],
  },
  {
    title: "Ayuda",
    links: [
      { label: "Preguntas frecuentes", href: pageUrl("faq"), internal: true },
      { label: "Términos y condiciones", doc: "TyC" },
      { label: "Política de datos", doc: "Datos" },
    ],
  },
];

const SOCIAL = [
  { key: "instagram", label: "Instagram", icon: instagramIcon },
  { key: "facebook", label: "Facebook", icon: facebookIcon },
  { key: "tiktok", label: "TikTok", icon: tiktokIcon },
  { key: "linkedin", label: "LinkedIn", icon: linkedinIcon },
] as const;

/** Footer v3.1 (368:37897): marca y redes, Subastas, Ayuda y Ubicación. */
export const Footer = () => (
  <footer className="border-t border-border-dark bg-bg-dark px-5 pb-8 pt-16 md:px-[104px]">
    <div className="mx-auto flex max-w-[1232px] flex-col gap-12">
      <Reveal variant="fade" className="flex flex-col gap-10 md:flex-row md:flex-wrap md:justify-between lg:flex-nowrap">
        <div className="flex flex-col gap-6">
          <div className="flex w-full max-w-[300px] flex-col gap-4">
            <Logo variant="white" width={212} />
            <p className="text-sm text-text-on-dark-muted">
              Subastas en línea de vehículos de bancos, aseguradoras y flotas en Colombia.
            </p>
          </div>
          <div className="flex items-center gap-[22px]">
            {SOCIAL.filter(s => SOCIAL_LINKS[s.key]).map(s => (
              <a
                key={s.key}
                href={SOCIAL_LINKS[s.key]!}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Me lo llevo en ${s.label}`}
                className="flex size-11 items-center justify-center rounded-full bg-[#5c5c5c] transition-colors hover:bg-[#6e6e6e]"
              >
                <img alt="" src={s.icon} className="size-5" />
              </a>
            ))}
          </div>
        </div>
        {COLUMNS.map(col => (
          <nav key={col.title} aria-label={col.title} className="flex flex-col gap-3">
            <p className="text-overline text-text-on-dark">{col.title}</p>
            {col.links.map(link =>
              link.doc ? (
                <LegalDocLink key={link.label} doc={link.doc} className={LINK_CLASS}>
                  {link.label}
                </LegalDocLink>
              ) : (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={link.internal ? linkHandler(link.href) : undefined}
                  target={link.external ? "_blank" : undefined}
                  rel={link.external ? "noopener noreferrer" : undefined}
                  className={LINK_CLASS}
                >
                  {link.label}
                </a>
              ),
            )}
          </nav>
        ))}
        <div className="flex flex-col gap-3">
          <p className="text-overline text-text-on-dark">Ubicación</p>
          <address className="text-sm not-italic text-text-on-dark-muted">
            Oficina: Carrera 56 N° 9-17, Bogotá
            <br />
            Patio: Parqueadero Sauzalito,
            <br />
            km 3 vía Siberia Funza
          </address>
        </div>
      </Reveal>
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border-dark pt-6">
        <p className="text-caption text-text-on-dark-muted">© {YEAR} Melollevo. Todos los derechos reservados.</p>
      </div>
    </div>
  </footer>
);

/** Botón flotante de WhatsApp (Frame 63, 112:5196). */
export const WhatsappFab = () => (
  <a
    href={whatsappUrl()}
    target="_blank"
    rel="noopener noreferrer"
    aria-label="Escríbenos por WhatsApp"
    className="fixed bottom-6 right-4 z-40 flex size-[62px] items-center justify-center rounded-full bg-whatsapp shadow-lg transition-transform hover:scale-105 md:right-5"
  >
    <img alt="" src={whatsappIcon} className="size-[27.556px]" />
  </a>
);
