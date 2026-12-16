import { useId, useState } from "react";

import arrowRightRed from "@/assets/icons/icon-arrow-right-red.svg";
import caretDown from "@/assets/icons/icon-caret-down-faq.svg";
import { Reveal } from "@/shared/ui/Reveal";
import { linkHandler, pageUrl } from "@/shared/lib/router";

import { FAQ_INTRO, FAQS } from "../content";

/** "Preguntas frecuentes" (138:2687): acordeón, una abierta a la vez. */
export const Faq = () => {
  const [open, setOpen] = useState<number | null>(0);
  const baseId = useId();

  return (
    <section id="faq" className="scroll-mt-20 bg-bg-light px-5 pb-14 pt-6 md:px-[104px]">
      <div className="mx-auto flex max-w-[1232px] flex-col gap-8 lg:flex-row lg:justify-between lg:gap-12">
        <Reveal variant="left" className="flex flex-col gap-[31px] lg:w-[360px] lg:shrink-0">
          <div className="flex flex-col gap-3">
            <h2 className="font-display text-[40px] leading-[42px] tracking-[0.4px] text-text-primary">
              Preguntas frecuentes
            </h2>
            <p className="text-base leading-[22px] text-text-secondary">{FAQ_INTRO}</p>
          </div>
          <a
            href={pageUrl("faq")}
            onClick={linkHandler(pageUrl("faq"))}
            className="group/link flex items-center gap-1.5 text-base font-medium text-text-primary hover:underline"
          >
            Ver todas las preguntas frecuentes
            <img
              alt=""
              src={arrowRightRed}
              width={20}
              height={20}
              className="size-5 transition-transform group-hover/link:translate-x-0.5"
            />
          </a>
        </Reveal>
        <Reveal variant="right" delay={120} className="flex w-full flex-col gap-2.5 lg:max-w-[824px]">
          {FAQS.map((faq, i) => {
            const isOpen = open === i;
            const panelId = `${baseId}-${i}`;
            return (
              <div key={faq.q} className="rounded-lg bg-surface-light px-[21px] py-[19px] shadow-card">
                <h3>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="flex w-full items-center justify-between gap-4 text-left text-base font-medium leading-[21px] text-text-primary transition-colors hover:text-action-primary"
                  >
                    {faq.q}
                    <img
                      alt=""
                      src={caretDown}
                      width={18}
                      height={18}
                      className={`size-[18px] shrink-0 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                </h3>
                <div
                  id={panelId}
                  hidden={!isOpen}
                  className="pt-3 text-[13px] leading-[21px] text-text-secondary motion-safe:animate-card-in"
                >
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
