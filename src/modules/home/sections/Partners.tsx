import { partnerFromCompany } from "@/shared/lib/partners";

/**
 * Aliados del carrusel (Carrousel Aliados 287:15126 / Confianza 138:2685), con los
 * logos incluidos en la landing. Orden del diseño primero; luego el resto.
 */
const PARTNER_KEYS = [
  "FINANDINA",
  "EQUIRENT",
  "SIMON",
  "FINANZAUTO",
  "CARFIAO",
  "CASATORO",
  "ASISYA",
  "DATACARRO",
  "BELLPI",
  "MOTORSYA",
  "VANTI",
];
const PARTNERS = PARTNER_KEYS.map(key => partnerFromCompany({ key, name: key, logo_url: null })).filter(
  p => p.logo,
);

/**
 * Cinta de logos que se desplaza sola (se detiene al pasar el mouse; con
 * "reducir movimiento" queda quieta y se puede deslizar). Los logos incluidos son
 * blancos: aquí se pintan en gris oscuro sobre el fondo claro, como en el diseño.
 */
export const Partners = () => (
  <section aria-label="Nuestros aliados" className="bg-bg-light px-5 pb-8 pt-8 md:px-[104px]">
    <div className="marquee mx-auto max-w-[1232px] overflow-hidden">
      <ul className="marquee-track flex w-max items-center">
        {[0, 1].map(copy =>
          PARTNERS.map(partner => (
            <li
              key={`${copy}-${partner.key}`}
              aria-hidden={copy === 1}
              className="mr-6 flex h-[65px] w-[153px] shrink-0 items-center justify-center px-4 md:mr-[63px]"
            >
              <img
                alt={copy === 1 ? "" : partner.name}
                src={partner.logo!}
                className="max-h-[38px] max-w-full object-contain opacity-70 brightness-0 transition-opacity hover:opacity-100"
              />
            </li>
          )),
        )}
      </ul>
    </div>
  </section>
);
