import { useCallback, useEffect, useState } from "react";

import arrowRight from "@/assets/icons/icon-arrow-right-light.svg";
import heroBg from "@/assets/images/hero-bg.webp";
import { CarouselArrow, CarouselDots } from "@/components/ui/Carousel";
import { useSession } from "@/context/SessionContext";
import { mainAppUrl, rememberRedirect, routes } from "@/lib/links";
import type { Banner } from "@/types/api";

import { useBanners } from "../hooks/useBanners";

const AUTOPLAY_MS = 7000;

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

/** Portada (99:2546 + 99:2671): la diapositiva del diseño y, tras ella, los banners. */
export const Hero = () => {
  const banners = useBanners();
  const { isAuthenticated } = useSession();
  const slides = 1 + banners.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const go = useCallback((i: number) => setIndex((i + slides) % slides), [slides]);

  useEffect(() => {
    if (slides < 2 || paused) return;
    const t = setInterval(() => setIndex(i => (i + 1) % slides), AUTOPLAY_MS);
    return () => clearInterval(t);
  }, [slides, paused]);

  return (
    <section
      id="home"
      aria-roledescription="carrusel"
      aria-label="Destacados"
      className="relative h-[560px] overflow-hidden bg-bg-dark md:h-[526px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        className="flex h-full transition-transform duration-700 ease-out"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        <div className="relative h-full w-full shrink-0" aria-hidden={index !== 0}>
          <img alt="" src={heroBg} className="ken-burns absolute inset-0 size-full object-cover" fetchPriority="high" />
          <div className="absolute inset-0 bg-gradient-to-r from-black to-transparent" />
          <div className="relative mx-auto flex h-full max-w-[1440px] items-center px-5 md:px-[104px]">
            <div className="flex max-w-[600px] flex-col gap-6">
              <div className="flex flex-col gap-4">
                <h1 style={{ animationDelay: "120ms" }} className="hero-in font-display text-[44px] leading-[46px] tracking-[0.4px] text-text-on-dark md:text-display-xl">
                  Compra vehículos de bancos y flotas,{" "}
                  <span className="text-info-teal">por debajo del precio de mercado</span>
                </h1>
                <p style={{ animationDelay: "280ms" }} className="hero-in max-w-[560px] text-base leading-7 text-text-on-dark-muted md:text-lg">
                  Mira fotos y precio de referencia sin registrarte. Puja desde tu celular, si no ganas, te devolvemos
                  el 100% de tu garantía.
                </p>
              </div>
              <div style={{ animationDelay: "440ms" }} className="hero-in flex flex-col items-start gap-3">
                <a
                  href="#como-funciona"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border-[1.5px] border-text-on-dark px-5 py-3 text-label-m text-text-on-dark transition-colors hover:bg-text-on-dark/10"
                  tabIndex={index === 0 ? 0 : -1}
                >
                  Cómo funciona la subasta
                  <img alt="" src={arrowRight} className="size-[18px]" />
                </a>
                <p className="text-caption text-text-on-dark-muted">
                  Consulta los{" "}
                  <a href={routes.help} className="text-text-on-dark underline" tabIndex={index === 0 ? 0 : -1}>
                    términos y condiciones
                  </a>
                  .
                </p>
              </div>
            </div>
          </div>
        </div>

        {banners.map((banner, i) => {
          const link = bannerHref(banner, isAuthenticated);
          const img = (
            <img
              alt={banner.name_image || "Banner"}
              src={banner.image_url}
              loading="lazy"
              className="size-full object-cover"
            />
          );
          return (
            <div key={banner.image_id} className="h-full w-full shrink-0 bg-bg-dark" aria-hidden={index !== i + 1}>
              {link ? (
                <a
                  href={link.href}
                  target={link.external ? "_blank" : undefined}
                  rel={link.external ? "noopener noreferrer" : undefined}
                  tabIndex={index === i + 1 ? 0 : -1}
                  onClick={() => link.href === routes.login && rememberRedirect(link.href)}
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
            direction="prev"
            label="Anterior"
            onClick={() => go(index - 1)}
            className="absolute left-3 top-1/2 -translate-y-1/2 md:left-9"
          />
          <CarouselArrow
            direction="next"
            label="Siguiente"
            onClick={() => go(index + 1)}
            className="absolute right-3 top-1/2 -translate-y-1/2 md:right-9"
          />
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2">
            <CarouselDots count={slides} active={index} onSelect={go} label="Diapositiva" />
          </div>
        </>
      )}
    </section>
  );
};
