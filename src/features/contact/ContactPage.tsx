import type { ReactNode } from "react";

import arrowRightRed from "@/assets/icons/icon-arrow-right-red.svg";
import whatsappIcon from "@/assets/icons/icon-whatsapp.svg";
import bannerImage from "@/assets/images/subastas-banner.webp";
import { ButtonLink } from "@/components/ui/Button";
import { LineIcon, type LineIconName } from "@/components/ui/LineIcon";
import { Reveal } from "@/components/ui/Reveal";
import { FaqAccordion } from "@/features/help/FaqAccordion";
import { CONTACT_FAQS } from "@/features/help/faqs";
import { Footer, WhatsappFab } from "@/features/landing/sections/Footer";
import { Header } from "@/features/landing/sections/Header";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { sellUrl, whatsappUrl } from "@/lib/links";
import { linkHandler, pageUrl } from "@/lib/router";

import { ContactForm } from "./ContactForm";

const PHONE_LABEL = "(601) 742 9019";
const PHONE_HREF = "tel:+576017429019";
const EMAIL = "servicioalcliente@melollevo.com.co";

const mapsUrl = (address: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

const PATIO_ADDRESS = "Parqueadero Sauzalito, km 3 vía Siberia – Funza";
const OFFICE_ADDRESS = "Carrera 56 N° 9-17, Bogotá D.C.";

// PENDIENTE NEGOCIO: horario. El diseño trae marcadores; se muestran tal cual hasta tener los datos.
const OPENING_HOURS = [
  { days: "Lunes a viernes", hours: "[00:00 – 00:00]" },
  { days: "Sábados", hours: "[00:00 – 00:00]" },
];

/** Contáctanos v3.1 / Desktop: canales, formulario, sedes, horario y preguntas frecuentes. */
export const ContactPage = () => {
  useDocumentTitle("Contáctanos | Me lo llevo");
  return (
    <>
      <Header />
      <main>
        <section className="relative isolate flex min-h-[300px] items-center justify-center overflow-hidden px-5 py-16 md:h-[388px]">
          <div aria-hidden className="absolute inset-0 -z-10">
            <img alt="" src={bannerImage} className="size-full object-cover" />
            {/* Oscurece la foto y la tiñe de rojo hacia los bordes, como el diseño. */}
            <div className="absolute inset-0 bg-[#000000b8]" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#7a0a0f]/70 via-transparent to-[#7a0a0f]/50" />
          </div>
          <div className="flex max-w-[560px] flex-col items-center gap-3 text-center">
            <h1 className="hero-in font-display text-[48px] leading-[48px] tracking-[0.5px] text-white md:text-[62px] md:leading-[62px]">
              Contáctanos
            </h1>
            <p className="hero-in max-w-[490px] text-base leading-6 text-white/85 [animation-delay:120ms] md:text-lg md:leading-[26px]">
              Escríbenos, llámanos o visítanos. Nuestro equipo te acompaña antes, durante y después de cada subasta.
            </p>
          </div>
        </section>

        <div className="bg-bg-light px-5 py-12 md:px-[104px] md:py-16">
          <div className="mx-auto flex max-w-[1232px] flex-col gap-12 md:gap-16">
            <Channels />
            <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
              <Reveal variant="fade" className="min-w-0 flex-1 rounded-xl border border-[#e5e5e5] bg-surface-light p-6 md:p-[37px]">
                <ContactForm />
              </Reveal>
              <aside className="flex flex-col gap-4 lg:w-[400px] lg:shrink-0" aria-label="Sedes y horario">
                <VisitCard />
                <HoursCard />
                <InspectionCard />
                <BusinessCard />
              </aside>
            </div>
          </div>
        </div>

        <FaqBlock />
      </main>
      <Footer />
      <WhatsappFab />
    </>
  );
};

/** "¿Cómo prefieres contactarnos?": WhatsApp, teléfono y correo. */
const Channels = () => (
  <section aria-labelledby="channels-title" className="flex flex-col gap-7">
    <Reveal className="flex flex-col gap-2">
      <h2 id="channels-title" className="font-display text-[34px] leading-[36px] tracking-[0.4px] text-text-primary md:text-[40px] md:leading-[42px]">
        ¿Cómo prefieres contactarnos?
      </h2>
      <p className="text-[15px] leading-[22px] text-text-secondary">
        Elige el canal que más te sirva. Para dudas rápidas te recomendamos WhatsApp.
      </p>
    </Reveal>
    <div className="grid gap-4 md:grid-cols-3">
      <ChannelCard
        icon={<img alt="" src={whatsappIcon} className="size-[22px]" />}
        iconClass="bg-whatsapp"
        label="WhatsApp"
        value="Chatea con un asesor"
        text="Resolvemos tus dudas sobre registro, garantía, subastas y pagos en horario hábil."
        action={
          <a
            href={whatsappUrl("Hola, quiero comunicarme con Me lo llevo.")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-whatsapp px-5 py-3 text-label-m whitespace-nowrap text-text-primary transition-[filter] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp"
          >
            <img alt="" src={whatsappIcon} className="size-5 brightness-0" />
            Escribir por WhatsApp
          </a>
        }
      />
      <ChannelCard
        icon={<LineIcon name="phone" size={20} />}
        label="Línea de atención"
        value={PHONE_LABEL}
        text="Llámanos en horario de atención y te orientamos paso a paso."
        action={
          <ButtonLink variant="secondary" href={PHONE_HREF}>
            Llamar ahora
          </ButtonLink>
        }
      />
      <ChannelCard
        icon={<LineIcon name="mail" size={20} />}
        label="Correo electrónico"
        // Si no cabe, el correo se parte después de la @ y no a mitad de palabra.
        value={
          <>
            servicioalcliente@
            <wbr />
            melollevo.com.co
          </>
        }
        text="Para solicitudes, visitas de inspección y capacitaciones sobre cómo participar."
        action={
          <ButtonLink variant="secondary" href={`mailto:${EMAIL}`}>
            Enviar un correo
          </ButtonLink>
        }
      />
    </div>
  </section>
);

const ChannelCard = ({
  icon,
  iconClass = "bg-surface-light-2 text-text-primary",
  label,
  value,
  text,
  action,
}: {
  icon: ReactNode;
  iconClass?: string;
  label: string;
  value: ReactNode;
  text: string;
  action: ReactNode;
}) => (
  <Reveal variant="up" className="flex min-h-[237px] flex-col gap-3 rounded-xl border border-[#e5e5e5] bg-surface-light p-[26px]">
    <span className={`flex size-[42px] items-center justify-center rounded-full ${iconClass}`}>{icon}</span>
    <p className="text-overline text-text-tertiary">{label}</p>
    <p className="text-[20px] leading-[26px] font-semibold break-words text-text-primary">{value}</p>
    <p className="flex-1 text-[14px] leading-[20px] text-text-secondary">{text}</p>
    <div className="pt-1 [&>a]:w-full sm:[&>a]:w-auto">{action}</div>
  </Reveal>
);

const SideCard = ({
  icon,
  title,
  className = "bg-surface-light border border-[#e5e5e5]",
  children,
}: {
  icon: LineIconName;
  title: string;
  className?: string;
  children: ReactNode;
}) => (
  <section className={`flex flex-col gap-4 rounded-xl p-[22px] ${className}`}>
    <h2 className="flex items-center gap-2 text-[17px] font-semibold text-text-primary">
      <LineIcon name={icon} size={20} className="text-action-primary" />
      {title}
    </h2>
    {children}
  </section>
);

const DirectionsLink = ({ address }: { address: string }) => (
  <a
    href={mapsUrl(address)}
    target="_blank"
    rel="noopener noreferrer"
    className="group/link inline-flex items-center gap-1 self-start text-[14px] font-semibold text-action-primary hover:underline"
  >
    Cómo llegar
    <img alt="" src={arrowRightRed} className="size-4 transition-transform group-hover/link:translate-x-0.5" />
  </a>
);

const VisitCard = () => (
  <SideCard icon="mapPin" title="Visítanos">
    {/* Sin iframe: el recuadro abre Google Maps con la dirección del patio. */}
    <a
      href={mapsUrl(PATIO_ADDRESS)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Ver la vitrina comercial en Google Maps"
      className="flex h-[150px] flex-col items-center justify-center gap-1.5 rounded-lg bg-[#eeeeee] text-[13px] text-text-tertiary transition-colors hover:bg-[#e6e6e6] hover:text-text-secondary"
    >
      <LineIcon name="mapPin" size={28} className="text-action-primary" />
      Mapa · Google Maps
    </a>
    <div className="flex flex-col gap-1">
      <p className="text-[15px] font-semibold text-text-primary">Vitrina comercial</p>
      <p className="text-[14px] leading-5 text-text-secondary">{PATIO_ADDRESS}</p>
      <DirectionsLink address={PATIO_ADDRESS} />
    </div>
    <hr className="border-[#e5e5e5]" />
    <div className="flex flex-col gap-1">
      <p className="text-[15px] font-semibold text-text-primary">Oficina administrativa</p>
      <p className="text-[14px] leading-5 text-text-secondary">{OFFICE_ADDRESS}</p>
      <DirectionsLink address={OFFICE_ADDRESS} />
    </div>
  </SideCard>
);

const HoursCard = () => (
  <SideCard icon="clock" title="Horario de atención">
    <dl className="flex flex-col gap-2 text-[14px]">
      {OPENING_HOURS.map(row => (
        <div key={row.days} className="flex justify-between gap-4">
          <dt className="text-text-secondary">{row.days}</dt>
          <dd className="font-medium text-text-primary tabular-nums">{row.hours}</dd>
        </div>
      ))}
    </dl>
  </SideCard>
);

const InspectionCard = () => (
  <SideCard icon="search" title="Visitas de inspección" className="bg-[#ededed]">
    <p className="text-[14px] leading-[21px] text-text-secondary">
      ¿Quieres ver un vehículo antes de ofertar? Escribe a{" "}
      <a href={`mailto:${EMAIL}?subject=${encodeURIComponent("Visita de inspección")}`} className="font-medium text-text-primary underline underline-offset-2">
        {EMAIL}
      </a>{" "}
      con el asunto “Visita de inspección”, el nombre completo y el número de identificación de quien asistirá.
    </p>
  </SideCard>
);

const BusinessCard = () => (
  <section className="flex flex-col gap-3 rounded-xl bg-bg-dark p-[22px]">
    <p className="text-overline text-text-on-dark-muted">Para empresas</p>
    <h2 className="font-display text-[32px] leading-[34px] tracking-[0.3px] text-white">¿Tu empresa quiere vender?</h2>
    <p className="text-[14px] leading-[21px] text-white/70">
      Evaluamos tus vehículos, definimos el alcance y los publicamos en una subasta dentro de la plataforma.
    </p>
    <ButtonLink variant="onDark" href={sellUrl()} target="_blank" rel="noopener noreferrer" className="mt-2 self-start">
      Vincular mi empresa
    </ButtonLink>
  </section>
);

/** Bloque de preguntas frecuentes (mismo esquema que el del home) con las de contacto. */
const FaqBlock = () => (
  <section className="bg-bg-light px-5 pb-16 md:px-[104px] md:pb-20">
    <div className="mx-auto flex max-w-[1232px] flex-col gap-8 lg:flex-row lg:justify-between lg:gap-12">
      <Reveal variant="left" className="flex flex-col gap-[31px] lg:w-[360px] lg:shrink-0">
        <div className="flex flex-col gap-3">
          <h2 className="font-display text-[40px] leading-[42px] tracking-[0.4px] text-text-primary">
            Preguntas frecuentes
          </h2>
          <p className="text-base leading-[22px] text-text-secondary">
            ¿No encuentras tu respuesta? Nuestro equipo te responde por WhatsApp en horario hábil.
          </p>
        </div>
        <a
          href={pageUrl("faq")}
          onClick={linkHandler(pageUrl("faq"))}
          className="group/link flex items-center gap-1.5 text-base font-medium text-text-primary hover:underline"
        >
          Ver todas las preguntas frecuentes
          <img
            alt=""
            src={arrowRightRed}
            width={20}
            height={20}
            className="size-5 transition-transform group-hover/link:translate-x-0.5"
          />
        </a>
      </Reveal>
      <Reveal variant="right" delay={120} className="w-full lg:max-w-[824px]">
        <FaqAccordion items={CONTACT_FAQS} />
      </Reveal>
    </div>
  </section>
);
