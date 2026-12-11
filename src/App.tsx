import { SessionProvider } from "@/context/SessionContext";
import { LandingPage } from "@/features/landing/LandingPage";

/** Una sola página: el resto de rutas (login, detalle, cuenta) son del front principal. */
export const App = () => (
  <SessionProvider>
    <LandingPage />
  </SessionProvider>
);
