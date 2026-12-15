import { SessionProvider } from "@/context/SessionContext";
import { AuctionsPage } from "@/features/auctions/AuctionsPage";
import { ContactPage } from "@/features/contact/ContactPage";
import { LotDetailPage } from "@/features/detail/LotDetailPage";
import { VehicleDetailPage } from "@/features/detail/VehicleDetailPage";
import { FaqPage } from "@/features/help/FaqPage";
import { LandingPage } from "@/features/landing/LandingPage";
import { type Page, usePage } from "@/lib/router";

const VIEWS: Record<Page, () => React.ReactNode> = {
  home: LandingPage,
  auctions: AuctionsPage,
  contact: ContactPage,
  faq: FaqPage,
  vehicle: VehicleDetailPage,
  lot: LotDetailPage,
};

/**
 * Vistas de la landing: home (Landing v3.1), listado de subastas (Subastas v3.1),
 * Contáctanos, Preguntas frecuentes y el detalle de vehículo y de lote (v3.1).
 * Login, registro y cuenta siguen en el front principal.
 */
export const App = () => {
  const View = VIEWS[usePage()];
  return (
    <SessionProvider>
      <View />
    </SessionProvider>
  );
};
