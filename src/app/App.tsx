import { AuctionsPage } from "@/modules/auctions";
import { ContactPage } from "@/modules/contact";
import { LotDetailPage, VehicleDetailPage } from "@/modules/detail";
import { FaqPage } from "@/modules/help";
import { LandingPage } from "@/modules/home";
import { type Page, usePage } from "@/shared/lib/router";
import { SessionProvider } from "@/shared/session/SessionContext";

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
