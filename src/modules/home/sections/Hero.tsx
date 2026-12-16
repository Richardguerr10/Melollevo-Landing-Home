import { useCallback, useEffect, useRef, useState } from "react";

import heroAutoIdeal from "@/assets/images/hero-auto-ideal.webp";
import heroB2b from "@/assets/images/hero-b2b.webp";
import heroFlotas from "@/assets/images/hero-flotas.webp";
import heroPse from "@/assets/images/hero-pse.webp";
import { CarouselArrow, CarouselDots } from "@/shared/ui/Carousel";
import { useSession } from "@/shared/session/SessionContext";
import { mainAppUrl, routes, sellUrl } from "@/shared/lib/links";
import type { Banner } from "@/shared/api/types/api";

import { useBanners } from "../hooks/useBanners";

const AUTOPLAY_MS = 7000;

/**
 * Diapositivas del diseño (Banner Hero 270:14111, variantes 270:14112, 270:14110,
 * 275:14304 y 278:14750). Son imágenes completas con el texto y el botón dentro de
 * la foto; el título y la descripción van también como texto oculto para lectores
 * de pantalla y buscadores, y toda la diapositiva enlaza al destino del botón.
 */
interface StaticSlide {
  image: string;
  title: string;
  text: string;
  cta: string;
  href: string;
  external?: boolean;
}

const STATIC_SLIDES: StaticSlide[] = [
  {
    image: heroFlotas,
    title: "Encuentra unidades estándar, semi-estándar y de recambio operativo",
    text: "Vehículos de desincorporación de flotas, utilitarios y unidades para reacondicionar. El inventario ideal para talleres, comerciantes y proyectos comerciales.",
    cta: "Cómo funciona la subasta",
    href: "#how-it-works",
  },
  {
    image: heroB2b,
    title: "Optimice la rotación de sus activos vehiculares y flotas corporativas",
    text: "Conectamos los vehículos de su empresa con una red consolidada de compradores a nivel nacional a través de subastas electrónicas.",
    cta: "Conoce nuestras soluciones B2B",
    href: sellUrl(),
    external: true,
  },
  {
    image: heroPse,
    title: "Participa y liquida tus vehículos fácil y seguro con PSE",
    text: "Habilita tu garantía de seriedad al instante para empezar a ofertar y realiza el pago de tus vehículos adjudicados mediante PSE, Bre-B o trasferencia directa.",
    cta: "Regístrate",
    href: routes.register,
  },
  {
    image: heroAutoIdeal,
    title: "Tu próximo auto está a una puja de distancia. Tu auto ideal te espera.",
    text: "Accede a un catálogo exclusivo de vehículos listos para ofertar en tiempo real. Regístrate, haz tu oferta y gana sin intermediarios ni sorpresas.",
    cta: "Regístrate",
    href: routes.register,
  },
];

/**
 * Destino del clic de un banner: misma regla que constants/bannerRedirects.ts del
 * front principal (las claves vienen de BANNER_REDIRECT_KEYS del backend).
 */
const BANNER_ROUTES: Record<string, { path: string; audience: "all" | "guest" | "auth" }> = {
  home: { path: "/auctions/home", audience: "all" },
  register: { path: "/register", audience: "guest" },
  login: { path: "/login", audience: "guest" },
  help: { path: "/help", audience: "all" },
  my_auctions: { path: "/users/auctions/me", audience: "auth" },
  vehicles_progress: { path: "/users/vehicles-progress/me", audience: "auth" },
  bids: { path: "/users/bids/me", audience: "auth" },
  contracts: { path: "/users/auctions/contract/me", audience: "auth" },
  profile: { path: "/users/profile/me", audience: "auth" },
};

const bannerHref = (banner: Banner, loggedIn: boolean): { href: string; external?: boolean } | null => {
  if (banner.redirect_file_url) return { href: banner.redirect_file_url, external: true };
  const target = banner.redirect_key ? BANNER_ROUTES[banner.redirect_key] : undefined;
  if (!target) return null;
  if (target.audience === "guest" && loggedIn) return null;
  if (target.audience === "auth" && !loggedIn) return { href: routes.login };
  return { href: mainAppUrl(target.path) };
};

/**
 * Imagen de la diapositiva. El titular va dentro de la imagen, así que el carrusel
 * mantiene la proporción del diseño (1440×526) y la imagen nunca se recorta.
 */
const slideImgClass = "size-full object-cover";

/** Portada (Banner Hero 273:14163): las 4 diapositivas del diseño y, tras ellas, los banners del backend. */
export const Hero = () => {
  const banners = useBanners();
  const { isAuthenticated } = useSession();
  const slides = STATIC_SLIDES.length + banners.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);

  const go = useCallback((i: number) => setIndex((i + slides) % slides), [slides]);

  useEffect(() => {
    if (slides < 2 || paused) return;
    const t = setInterval(() => setIndex(i => (i + 1) % slides), AUTOPLAY_MS);
    return () => clearInterval(t);
  }, [slides, paused]);

  // En celular la altura baja para que quepa el texto de la imagen (anclada a la izquierda).
  return (
    <section
      id="home"
      aria-roledescription="carrusel"
      aria-label="Destacados"
      className="relative aspect-[1440/526] w-full overflow-hidden bg-bg-dark"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      // En celular (sin flechas) se cambia de diapositiva deslizando.
      onTouchStart={e => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={e => {
        if (touchX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
      }}
    >
      <div
        className="flex h-full transition-transform duration-700 ease-out"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {STATIC_SLIDES.map((slide, i) => {
          const active = index === i;
          const Heading = i === 0 ? "h1" : "h2";
          return (
            <div key={slide.image} className="relative h-full w-full shrink-0" aria-hidden={!active}>
              <a
                href={slide.href}
                target={slide.external ? "_blank" : undefined}
                rel={slide.external ? "noopener noreferrer" : undefined}
                tabIndex={active ? 0 : -1}
                className="block size-full"
              >
                <img
                  alt=""
                  src={slide.image}
                  className={slideImgClass}
                  fetchPriority={i === 0 ? "high" : undefined}
                  loading={i === 0 ? undefined : "lazy"}
                />
                <span className="sr-only">
                  <Heading>{slide.title}</Heading>
                  <span>{slide.text}</span>
                  <span>{slide.cta}</span>
                </span>
              </a>
            </div>
          );
        })}

        {banners.map((banner, i) => {
          const pos = STATIC_SLIDES.length + i;
          const link = bannerHref(banner, isAuthenticated);
          const img = (
            <img alt={banner.name_image || "Banner"} src={banner.image_url} loading="lazy" className={slideImgClass} />
          );
          return (
            <div key={banner.image_id} className="h-full w-full shrink-0 bg-bg-dark" aria-hidden={index !== pos}>
              {link ? (
                <a
                  href={link.href}
                  target={link.external ? "_blank" : undefined}
                  rel={link.external ? "noopener noreferrer" : undefined}
                  tabIndex={index === pos ? 0 : -1}
                  className="block size-full"
                >
                  {img}
                </a>
              ) : (
                img
              )}
            </div>
          );
        })}
      </div>

      {slides > 1 && (
        <>
          <CarouselArrow
            tone="light"
            direction="prev"
            label="Anterior"
            onClick={() => go(index - 1)}
            className="absolute left-3 top-1/2 -translate-y-1/2 max-md:hidden md:left-9"
          />
          <CarouselArrow
            tone="light"
            direction="next"
            label="Siguiente"
            onClick={() => go(index + 1)}
            className="absolute right-3 top-1/2 -translate-y-1/2 max-md:hidden md:right-9"
          />
          <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 md:bottom-4">
            <CarouselDots count={slides} active={index} onSelect={go} label="Diapositiva" />
          </div>
        </>
      )}
    </section>
  );
};
