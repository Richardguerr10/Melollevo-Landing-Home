import { createElement, type CSSProperties, type ReactNode, useEffect, useState } from "react";

/**
 * Aparición al hacer scroll: el contenido entra (desplazamiento, leve desenfoque)
 * cuando llega a la pantalla, una sola vez. Un único IntersectionObserver para
 * toda la página. Con "reducir movimiento" se muestra sin animación (ver CSS).
 */
export type RevealVariant = "up" | "left" | "right" | "scale" | "fade";

const callbacks = new WeakMap<Element, () => void>();
let observer: IntersectionObserver | null = null;

const observe = (el: Element, onShow: () => void) => {
  if (typeof IntersectionObserver === "undefined") {
    onShow();
    return () => undefined;
  }
  observer ??= new IntersectionObserver(
    entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        callbacks.get(entry.target)?.();
        callbacks.delete(entry.target);
        observer?.unobserve(entry.target);
      }
    },
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
  );
  callbacks.set(el, onShow);
  observer.observe(el);
  return () => {
    callbacks.delete(el);
    observer?.unobserve(el);
  };
};

export const Reveal = ({
  as = "div",
  variant = "up",
  delay = 0,
  className,
  children,
}: {
  as?: "div" | "li" | "section" | "header";
  variant?: RevealVariant;
  /** Retraso en ms (para escalonar elementos de una lista). */
  delay?: number;
  className?: string;
  children: ReactNode;
}) => {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!node) return;
    return observe(node, () => setShown(true));
  }, [node]);

  return createElement(
    as,
    {
      ref: setNode,
      className,
      "data-reveal": variant,
      "data-shown": shown ? "" : undefined,
      style: { "--reveal-delay": `${delay}ms` } as CSSProperties,
    },
    children,
  );
};

/** Barra roja bajo los títulos de sección: crece cuando la sección aparece. */
export const TitleAccent = ({ className = "" }: { className?: string }) => (
  <span aria-hidden className={`reveal-bar block h-1 w-14 rounded-full bg-action-primary ${className}`} />
);
