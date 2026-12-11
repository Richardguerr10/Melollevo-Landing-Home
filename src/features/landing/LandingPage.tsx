import { useCallback, useRef, useState } from "react";

import type { CatalogFilters, LandingEvent } from "./model";
import { useFavoritesSync } from "./hooks/useFavorites";
import { useActiveEvents } from "./hooks/useActiveEvents";
import { Alerts } from "./sections/Alerts";
import { Catalog } from "./sections/Catalog";
import { EventStrip } from "./sections/EventStrip";
import { EventsSection } from "./sections/EventsSection";
import { Faq } from "./sections/Faq";
import { Favorites } from "./sections/Favorites";
import { Footer, WhatsappFab } from "./sections/Footer";
import { Header } from "./sections/Header";
import { Hero } from "./sections/Hero";
import { HowItWorks } from "./sections/HowItWorks";

/**
 * Landing v2.0 · reemplazo del MainAuctionPage del front principal.
 * Orden de secciones del frame 99:1934 de Figma, completado con "Cómo funciona"
 * (110:4328), FAQ (66:359) y Alertas (110:4089).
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
        <Faq />
        <Alerts />
      </main>
      <Footer />
      <WhatsappFab />
    </>
  );
};
