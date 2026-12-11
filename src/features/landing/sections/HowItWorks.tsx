import arrowRight from "@/assets/icons/icon-arrow-right-bold.svg";
import { routes } from "@/lib/links";
import { Reveal, TitleAccent } from "@/components/ui/Reveal";

import { COSTS, HOW_IT_WORKS_STEPS } from "../content";

/** "Así compras en Me lo llevo" (110:4328). */
export const HowItWorks = () => (
  <section id="como-funciona" className="scroll-mt-20 bg-surface-light px-5 py-20 md:px-[104px]">
    <div className="mx-auto flex max-w-[1232px] flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Reveal className="flex flex-col gap-2">
          <p className="text-overline text-action-primary">Cómo funciona</p>
          <h2 className="text-display-l text-text-primary">Así compras en Me lo llevo</h2>
          <TitleAccent />
          <p className="max-w-[640px] text-base text-text-secondary">
            Cuatro pasos, sin intermediarios. Todo el proceso se hace en línea.
          </p>
        </Reveal>
        <a href={routes.help} className="flex items-center gap-1.5 text-label-m text-text-primary underline">
          Ver reglas y bases del evento
          <img alt="" src={arrowRight} className="size-[18px]" />
        </a>
      </div>

      <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {HOW_IT_WORKS_STEPS.map((step, i) => (
          <Reveal
            as="li"
            key={step.title}
            delay={i * 120}
            className="group/step flex flex-col gap-3 rounded-xl bg-bg-light p-6 transition duration-300 hover:bg-white hover:shadow-card motion-safe:hover:-translate-y-1"
          >
            <span className="flex size-10 items-center justify-center rounded-full bg-text-primary text-label-m text-surface-light transition-colors duration-300 group-hover/step:bg-action-primary">
              {i + 1}
            </span>
            <h3 className="text-xl font-semibold leading-7 text-text-primary">{step.title}</h3>
            <p className="text-base text-text-secondary">{step.text}</p>
          </Reveal>
        ))}
      </ol>

      <Reveal variant="fade" delay={200}>
      <dl className="grid grid-cols-1 overflow-hidden rounded-xl border border-border-light sm:grid-cols-2 lg:grid-cols-4">
        {COSTS.map((cost, i) => (
          <div
            key={cost.title}
            className={`flex flex-col gap-1 px-6 py-5 ${i > 0 ? "border-t border-border-light sm:border-t-0" : ""} ${
              i % 2 === 1 ? "sm:border-l" : ""
            } ${i >= 2 ? "sm:border-t lg:border-t-0" : ""} ${i > 0 ? "lg:border-l" : ""} border-border-light`}
          >
            <dt className="text-overline text-text-tertiary">{cost.title}</dt>
            <dd className="text-sm text-text-primary">{cost.text}</dd>
          </div>
        ))}
      </dl>
      </Reveal>
    </div>
  </section>
);
