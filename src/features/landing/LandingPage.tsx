import { useCallback, useRef, useState } from "react";

import type { CatalogFilters, LandingEvent } from "./model";
import { useFavoritesSync } from "./hooks/useFavorites";
import { useActiveEvents } from "./hooks/useActiveEvents";
import { Catalog } from "./sections/Catalog";
import { EventStrip } from "./sections/EventStrip";
import { EventsSection } from "./sections/EventsSection";
import { Faq } from "./sections/Faq";
import { Favorites } from "./sections/Favorites";
import { Footer, WhatsappFab } from "./sections/Footer";
import { Guarantee } from "./sections/Guarantee";
import { Header } from "./sections/Header";
import { Hero } from "./sections/Hero";
import { HowItWorks } from "./sections/HowItWorks";
import { Partners } from "./sections/Partners";
import { SellCta } from "./sections/SellCta";

/**
 * Landing v3.1 · reemplazo del MainAuctionPage del front principal.
 * Orden de secciones del frame "Landing v3.1 / Desktop" (112:4625) de Figma.
 * "Mis favoritos" no está en el diseño: solo aparece si el usuario tiene favoritos
 * (el ícono de corazón del Header enlaza a #favorites).
 */
export const LandingPage = () => {
  const { events, loading } = useActiveEvents();
  useFavoritesSync();
  const [filters, setFilters] = useState<CatalogFilters>({ mode: "vehicles" });
  const catalogRef = useRef<HTMLElement>(null);

  const scrollToCatalog = () =>
    requestAnimationFrame(() => catalogRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));

  const viewEvent = useCallback((event: LandingEvent) => {
    setFilters({ mode: event.kind, eventId: event.id });
    scrollToCatalog();
  }, []);

  const search = useCallback((text: string) => {
    setFilters(prev => (text ? { mode: "vehicles", search: text } : { ...prev, search: undefined }));
    if (text) scrollToCatalog();
  }, []);

  return (
    <>
      <Header onSearch={search} />
      <main>
        <Hero />
        <EventStrip events={events} loading={loading} onViewEvent={viewEvent} />
        <Catalog ref={catalogRef} filters={filters} onChange={setFilters} events={events} />
        <EventsSection events={events} loading={loading} onViewEvent={viewEvent} />
        <Favorites events={events} />
        <HowItWorks />
        <Guarantee />
        <Partners />
        <Faq />
        <SellCta />
      </main>
      <Footer />
      <WhatsappFab />
    </>
  );
};
