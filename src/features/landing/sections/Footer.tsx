import whatsappIcon from "@/assets/icons/icon-whatsapp.svg";
import { Logo } from "@/components/ui/Logo";
import { routes, whatsappUrl } from "@/lib/links";
import { Reveal } from "@/components/ui/Reveal";

const YEAR = new Date().getFullYear();

const COLUMNS = [
  {
    title: "Subastas",
    links: [
      { label: "Eventos activos", href: "#eventos" },
      { label: "Vehículos disponibles", href: "#catalogo" },
      { label: "Cómo funciona", href: "#como-funciona" },
      {
        label: "Vender o consignar",
        href: whatsappUrl("Hola, quiero vender o consignar un vehículo en Me lo llevo."),
        external: true,
      },
    ],
  },
  {
    title: "Ayuda",
    links: [
      { label: "Preguntas frecuentes", href: "#preguntas" },
      { label: "Términos y condiciones", href: routes.help },
      { label: "Política de datos", href: routes.help },
      { label: "Bases de los eventos", href: routes.help },
    ],
  },
];

/** Footer (110:4101). */
export const Footer = () => (
  <footer className="border-t border-border-dark bg-bg-dark px-5 pb-8 pt-16 md:px-[104px]">
    <div className="mx-auto flex max-w-[1232px] flex-col gap-12">
      <Reveal variant="fade" className="flex flex-col gap-10 md:flex-row md:justify-between">
        <div className="flex max-w-[300px] flex-col gap-4">
          <Logo variant="white" width={212} />
          <p className="text-sm text-text-on-dark-muted">
            Subastas en línea de vehículos de bancos, aseguradoras y flotas en Colombia.
          </p>
        </div>
        {COLUMNS.map(col => (
          <nav key={col.title} aria-label={col.title} className="flex flex-col gap-3">
            <p className="text-overline text-text-on-dark">{col.title}</p>
            {col.links.map(link => (
              <a
                key={link.label}
                href={link.href}
                target={"external" in link ? "_blank" : undefined}
                rel={"external" in link ? "noopener noreferrer" : undefined}
                className="text-sm whitespace-nowrap text-text-on-dark-muted transition duration-200 hover:text-text-on-dark motion-safe:hover:translate-x-0.5"
              >
                {link.label}
              </a>
            ))}
          </nav>
        ))}
        <div className="flex flex-col gap-3">
          <p className="text-overline text-text-on-dark">Ubicación</p>
          <address className="text-sm not-italic text-text-on-dark-muted">Oficina: Carrera 56 N° 9-17, Bogotá</address>
        </div>
      </Reveal>
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border-dark pt-6">
        <p className="text-caption text-text-on-dark-muted">© {YEAR} Melollevo. Todos los derechos reservados.</p>
      </div>
    </div>
  </footer>
);

/** Botón flotante de WhatsApp (110:4327). */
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
