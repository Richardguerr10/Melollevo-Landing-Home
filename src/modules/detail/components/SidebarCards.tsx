import { useState } from "react";

import whatsappIcon from "@/assets/icons/icon-whatsapp.svg";
import playIcon from "@/assets/icons/icon-play.svg";
// Misma foto del bloque "Aprende a subastar" del home (HowItWorks).
import videoPoster from "@/assets/images/hero-bg.webp";
import { LineIcon } from "@/shared/ui/LineIcon";
import { TUTORIAL_VIDEO_URL } from "@/shared/config/env";
import { whatsappUrl } from "@/shared/lib/links";
import { linkHandler, pageUrl } from "@/shared/lib/router";
import { embedUrl } from "@/shared/lib/video";

/** Video "Aprende a subastar" en versión de barra lateral (mismo VITE_TUTORIAL_VIDEO_URL que el home). */
export const VideoCard = () => {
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
            className="aspect-video w-full border-0"
          />
        ) : (
          <video src={TUTORIAL_VIDEO_URL} controls autoPlay className="aspect-video w-full" />
        )}
      </div>
    );
  }

  return (
    <div className="relative flex aspect-video flex-col items-center justify-center gap-3 overflow-hidden rounded-xl px-5 text-center">
      <img alt="" src={videoPoster} loading="lazy" className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-black/55" />
      <p className="relative font-display text-[26px] leading-[26px] text-white/80">
        Tu próximo vehículo <span className="text-action-primary">está esperando</span>
      </p>
      {TUTORIAL_VIDEO_URL && (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className="relative flex size-14 items-center justify-center rounded-full bg-white/20 backdrop-blur-[2px] transition duration-300 hover:scale-105 hover:bg-white/30"
        >
          <img alt="" src={playIcon} className="ml-1 size-6" />
          <span className="sr-only">Ver cómo funciona la subasta</span>
        </button>
      )}
    </div>
  );
};

/** "¿Primera vez en una subasta?" con "Cómo pujar" y WhatsApp. */
export const FirstTimeCard = () => {
  const howUrl = pageUrl("home", undefined, "how-it-works");
  return (
    <div className="flex gap-3 rounded-xl border border-border-light bg-surface-light p-5">
      <LineIcon name="info" size={20} className="mt-0.5 shrink-0 text-action-primary" />
      <div className="flex flex-col gap-3">
        <p className="text-sm leading-[21px] text-text-secondary">
          <span className="font-semibold text-text-primary">¿Primera vez en una subasta?</span> Mira cómo funciona en 4
          pasos o escríbenos y te guiamos.
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-[14px] font-semibold">
          <a href={howUrl} onClick={linkHandler(howUrl)} className="text-action-primary hover:underline">
            Cómo pujar
          </a>
          <a
            href={whatsappUrl("Hola, es mi primera vez en una subasta de Me lo llevo y tengo dudas.")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-text-primary hover:underline"
          >
            <img alt="" src={whatsappIcon} className="size-4 brightness-0" />
            Escribir por WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
};
