import refreshIcon from "@/assets/icons/icon-arrow-clockwise-teal.svg";
import lockIcon from "@/assets/icons/icon-lock-teal.svg";
import shieldIcon from "@/assets/icons/icon-shield-check-teal.svg";
import { buttonClass } from "@/components/ui/Button";
import { LegalDocLink } from "@/components/ui/LegalDocLink";
import { Reveal } from "@/components/ui/Reveal";

const POINTS = [
  { icon: shieldIcon, text: "Pago seguro por PSE desde cualquier banco" },
  { icon: refreshIcon, text: "Reembolsable" },
  { icon: lockIcon, text: "Tu garantía solo se aplica si te adjudicas el vehículo" },
];

/** "Paga tu garantía por PSE…" (Banner PSE y garantía, 138:2660). */
export const Guarantee = () => (
  <section aria-labelledby="garantia-title" className="bg-bg-light px-5 pb-14 md:px-[104px]">
    <Reveal
      variant="scale"
      className="mx-auto flex max-w-[1232px] flex-col gap-8 rounded-2xl bg-bg-dark px-6 py-10 md:px-12 lg:flex-row lg:items-center lg:justify-between lg:py-11"
    >
      <div className="flex max-w-[756px] flex-col gap-4">
        <h2 id="garantia-title" className="text-display-l text-text-on-dark">
          Paga tu garantía por PSE. Si no ganas, <span className="text-info-teal">te la devolvemos completa.</span>
        </h2>
        <p className="text-base text-text-on-dark-muted">
          El depósito de garantía te habilita para pujar. Lo pagas fácilmente desde cualquier dispositivo mediante PSE,
          sin salir de la página.
        </p>
        <p className="text-caption text-text-on-dark-muted">
          *Aplican términos y condiciones. Consulta las bases de cada subasta.
        </p>
      </div>
      <div className="flex w-full flex-col gap-3 lg:w-[380px] lg:shrink-0">
        <ul className="flex flex-col gap-3">
          {POINTS.map(point => (
            <li
              key={point.text}
              className="flex min-h-[52px] items-center gap-3 rounded-lg border border-border-dark bg-surface-dark-1 px-[23px] py-[15px]"
            >
              <img alt="" src={point.icon} width={22} height={22} className="size-[22px] shrink-0" />
              <span className="text-label-s text-text-on-dark">{point.text}</span>
            </li>
          ))}
        </ul>
        <LegalDocLink doc="TyC" className={`${buttonClass("onDark")} self-start`}>
          Ver términos y condiciones
        </LegalDocLink>
      </div>
    </Reveal>
  </section>
);
