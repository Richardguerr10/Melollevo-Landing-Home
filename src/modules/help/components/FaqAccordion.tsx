import { useId, useState } from "react";

import caretDown from "@/assets/icons/icon-caret-down-faq.svg";
import { whatsappUrl } from "@/shared/lib/links";

import type { FaqItem } from "../faqs";

/**
 * Acordeón de preguntas (mismo aspecto que el bloque del home): tarjetas blancas,
 * varias pueden estar abiertas a la vez. `defaultOpen` son índices abiertos al montar;
 * para reabrir otras desde fuera, cambia la `key` del componente.
 */
export const FaqAccordion = ({ items, defaultOpen = [0] }: { items: FaqItem[]; defaultOpen?: number[] }) => {
  const [open, setOpen] = useState(() => new Set(defaultOpen.map(i => items[i]?.q).filter(Boolean)));
  const baseId = useId();

  const toggle = (q: string) =>
    setOpen(prev => {
      const next = new Set(prev);
      if (!next.delete(q)) next.add(q);
      return next;
    });

  return (
    <div className="flex flex-col gap-2.5">
      {items.map((item, i) => {
        const isOpen = open.has(item.q);
        const panelId = `${baseId}-${i}`;
        return (
          <div key={item.q} className="rounded-lg bg-surface-light px-[21px] py-[19px] shadow-card">
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(item.q)}
                className="flex w-full items-center justify-between gap-4 text-left text-base font-medium leading-[21px] text-text-primary transition-colors hover:text-action-primary"
              >
                {item.q}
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
              className="pt-3 text-[14px] leading-[22px] text-text-secondary motion-safe:animate-card-in"
            >
              <FaqAnswer item={item} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Cada "\n" de la respuesta es un renglón (listas numeradas o con viñetas). */
const FaqAnswer = ({ item }: { item: FaqItem }) => {
  if (item.a === null) {
    // PENDIENTE NEGOCIO: respuesta sin redactar; mientras tanto se invita a escribir.
    return (
      <p>
        Aún estamos preparando esta respuesta.{" "}
        <a
          href={whatsappUrl(`Hola, tengo una pregunta: ${item.q}`)}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-action-primary underline underline-offset-2 hover:text-action-primary-hover"
        >
          Escríbenos por WhatsApp
        </a>{" "}
        y te ayudamos.
      </p>
    );
  }
  const lines = item.a.split("\n");
  if (lines.length === 1) return <p>{item.a}</p>;
  return (
    <div className="flex flex-col gap-1">
      {lines.map((line, i) => (
        <p key={i}>{line}</p>
      ))}
    </div>
  );
};
