import { useId, useState } from "react";

import caretDown from "@/assets/icons/icon-caret-down-lg.svg";
import plusIcon from "@/assets/icons/icon-plus.svg";
import { Reveal, TitleAccent } from "@/components/ui/Reveal";

import { FAQS, SUPPORT_HOURS } from "../content";

/** "Resolvemos tus dudas antes de pujar" (66:359): acordeón, una abierta a la vez. */
export const Faq = () => {
  const [open, setOpen] = useState<number | null>(0);
  const baseId = useId();

  return (
    <section id="preguntas" className="scroll-mt-20 bg-bg-light px-5 py-20 md:px-[104px]">
      <div className="mx-auto flex max-w-[1232px] flex-col gap-10 lg:flex-row lg:gap-16">
        <Reveal variant="left" className="flex flex-col gap-3 lg:w-[400px] lg:shrink-0">
          <p className="text-overline text-action-primary">Preguntas frecuentes</p>
          <h2 className="text-display-l text-text-primary">Resolvemos tus dudas antes de pujar</h2>
          <TitleAccent />
          <p className="text-base text-text-secondary">{SUPPORT_HOURS}</p>
        </Reveal>
        <Reveal variant="right" delay={120} className="flex-1 overflow-hidden rounded-xl border border-border-light bg-surface-light">
          {FAQS.map((faq, i) => {
            const isOpen = open === i;
            const panelId = `${baseId}-${i}`;
            return (
              <div key={faq.q} className={`px-6 py-5 ${i > 0 ? "border-t border-border-light" : ""}`}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="group/faq flex w-full items-center justify-between gap-4 text-left text-[17px] font-semibold leading-6 text-text-primary transition-colors hover:text-action-primary"
                  >
                    {faq.q}
                    <img
                      alt=""
                      src={isOpen ? caretDown : plusIcon}
                      className={`size-5 shrink-0 transition-transform duration-300 ${isOpen ? "rotate-180" : "group-hover/faq:rotate-90"}`}
                    />
                  </button>
                </h3>
                <div id={panelId} hidden={!isOpen} className="pt-3 text-base text-text-secondary motion-safe:animate-card-in">
                  {faq.a}
                </div>
              </div>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
};
