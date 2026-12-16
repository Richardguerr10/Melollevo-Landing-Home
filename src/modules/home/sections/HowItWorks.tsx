import { useState } from "react";

import creditCardIcon from "@/assets/icons/icon-credit-card-red.svg";
import gavelIcon from "@/assets/icons/icon-gavel-red.svg";
import keyIcon from "@/assets/icons/icon-key-red.svg";
import playIcon from "@/assets/icons/icon-play.svg";
import userIcon from "@/assets/icons/icon-user-red.svg";
// PENDIENTE: la foto del video del diseño (fondo de 156:1020) no se pudo descargar de
// Figma (límite de llamadas del MCP); se usa la del patio de la portada v2.0 mientras tanto.
import videoPoster from "@/assets/images/hero-bg.webp";
import { ButtonLink } from "@/shared/ui/Button";
import { Logo } from "@/shared/ui/Logo";
import { Reveal } from "@/shared/ui/Reveal";
import { TUTORIAL_VIDEO_URL } from "@/shared/config/env";
import { routes, whatsappUrl } from "@/shared/lib/links";
import { linkHandler, pageUrl } from "@/shared/lib/router";
import { embedUrl } from "@/shared/lib/video";

import { HOW_IT_WORKS_STEPS } from "../content";

const STEP_ICONS = [userIcon, creditCardIcon, gavelIcon, keyIcon];

/** "Pujar en melollevo es así de fácil" (Frame 463, 138:3006): pasos (257:13334), video y llamados. */
export const HowItWorks = () => (
  <section id="how-it-works" className="scroll-mt-20 bg-bg-light px-5 pb-14 pt-14 md:px-[104px]">
    <div className="mx-auto flex max-w-[1232px] flex-col">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Reveal className="flex flex-col gap-2">
          <h2 className="font-display text-[40px] leading-[42px] tracking-[0.4px] text-text-primary">
            Pujar en melollevo es así de fácil
          </h2>
          <p className="text-sm text-text-secondary">Cuatro pasos, todo desde tu dispositivo.</p>
        </Reveal>
        {/* La guía paso a paso vive en el tema "Cómo participar" de Preguntas frecuentes. */}
        <ButtonLink
          variant="secondary"
          href={pageUrl("faq", undefined, "how-to-bid")}
          onClick={linkHandler(pageUrl("faq", undefined, "how-to-bid"))}
        >
          Ver guía completa
        </ButtonLink>
      </div>

      <ol className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-[20px]">
        {HOW_IT_WORKS_STEPS.map((step, i) => (
          <Reveal
            as="li"
            key={step.title}
            delay={i * 120}
            className="flex flex-col gap-3.5 rounded-xl bg-surface-light p-[25px] shadow-card transition duration-300 hover:shadow-[0_12px_28px_rgba(0,0,0,0.1)] motion-safe:hover:-translate-y-1"
          >
            <div className="flex items-center justify-between">
              <span className="flex size-11 items-center justify-center rounded-full bg-text-primary font-display text-2xl leading-none text-surface-light">
                {i + 1}
              </span>
              <img alt="" src={STEP_ICONS[i]} width={28} height={28} className="size-7" />
            </div>
            <h3 className="text-lg font-semibold leading-6 text-text-primary">{step.title}</h3>
            <p className="text-sm leading-[21px] text-text-secondary">{step.text}</p>
          </Reveal>
        ))}
      </ol>

      <Reveal variant="fade" className="mt-7">
        <TutorialVideo />
      </Reveal>

      <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
        <ButtonLink variant="primary" href={routes.register} className="px-5 py-3">
          Registrarme gratis
        </ButtonLink>
        <a
          href={whatsappUrl("Hola, tengo dudas sobre cómo pujar en Me lo llevo.")}
          target="_blank"
          rel="noopener noreferrer"
          className="text-label-s text-text-primary underline hover:text-action-primary"
        >
          ¿Tienes dudas? Escríbenos por WhatsApp
        </a>
      </div>
    </div>
  </section>
);

/**
 * Bloque de video (156:1020): foto con título, botón de reproducir y logo.
 * El video se configura con VITE_TUTORIAL_VIDEO_URL (.mp4, YouTube o Vimeo) y se
 * reproduce ahí mismo. Sin URL se muestra solo la imagen, sin botón.
 */
const TutorialVideo = () => {
  const [playing, setPlaying] = useState(false);

  if (playing && TUTORIAL_VIDEO_URL) {
    const embed = embedUrl(TUTORIAL_VIDEO_URL);
    return (
      <div className="overflow-hidden rounded-xl bg-black">
        {embed ? (
          <iframe
            src={embed}
            title="Aprende a subastar desde nuestra plataforma"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            className="aspect-[1232/486] w-full border-0"
          />
        ) : (
          <video src={TUTORIAL_VIDEO_URL} controls autoPlay className="aspect-[1232/486] w-full" />
        )}
      </div>
    );
  }

  const playClass =
    "group/play flex size-[72px] items-center justify-center rounded-full bg-white/20 backdrop-blur-[2px] transition duration-300 hover:scale-105 hover:bg-white/30 md:size-[100px]";
  const playContent = (
    <>
      <img alt="" src={playIcon} width={38} height={38} className="ml-1 size-[30px] md:size-[38px]" />
      <span className="sr-only">Ver cómo funciona la subasta</span>
    </>
  );

  return (
    <div className="relative flex min-h-[380px] flex-col items-center justify-between gap-6 overflow-hidden rounded-xl px-5 py-8 text-center sm:min-h-0 sm:aspect-[1232/486] md:py-[61px]">
      <img alt="" src={videoPoster} loading="lazy" className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-black/45" />
      <p className="relative font-display text-[32px] leading-[30px] text-white/60 md:text-[52px] md:leading-[38px]">
        Tu próximo vehículo <span className="text-action-primary/90">podría estar aquí</span>
      </p>
      {TUTORIAL_VIDEO_URL ? (
        <button type="button" onClick={() => setPlaying(true)} className={`relative ${playClass}`}>
          {playContent}
        </button>
      ) : (
        // Sin video: mismo espacio que el botón para no mover el texto.
        <span aria-hidden className="relative size-[72px] md:size-[100px]" />
      )}
      <div className="relative flex flex-col items-center gap-4 md:gap-[47px]">
        <p className="font-display text-2xl leading-6 text-white/60 md:text-[40px] md:leading-[29px]">
          Aprende a subastar desde nuestra plataforma
        </p>
        <span className="opacity-60">
          <Logo variant="white" width={265} />
        </span>
      </div>
    </div>
  );
};
