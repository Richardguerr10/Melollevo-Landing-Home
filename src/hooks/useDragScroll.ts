import { type RefObject, useEffect } from "react";

/**
 * Desplazamiento horizontal arrastrando con el mouse (escritorio). El táctil ya lo
 * hace el navegador; el teclado no cambia. Si hubo arrastre, se anula el clic que
 * llega al soltar para no seleccionar la tarjeta sobre la que se soltó.
 */
export const useDragScroll = (ref: RefObject<HTMLElement | null>) => {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let startX = 0;
    let startScroll = 0;
    let pointerId: number | null = null;
    let dragged = false;

    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0 || el.scrollWidth <= el.clientWidth) return;
      pointerId = e.pointerId;
      startX = e.clientX;
      startScroll = el.scrollLeft;
      dragged = false;
    };
    const move = (e: PointerEvent) => {
      if (pointerId !== e.pointerId) return;
      const dx = e.clientX - startX;
      if (!dragged && Math.abs(dx) < 5) return;
      if (!dragged) {
        dragged = true;
        el.setPointerCapture(e.pointerId);
        el.dataset.dragging = "true";
      }
      el.scrollLeft = startScroll - dx;
      e.preventDefault();
    };
    const up = (e: PointerEvent) => {
      if (pointerId !== e.pointerId) return;
      pointerId = null;
      delete el.dataset.dragging;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    };
    const click = (e: MouseEvent) => {
      if (!dragged) return;
      dragged = false;
      e.preventDefault();
      e.stopPropagation();
    };
    // Las imágenes y enlaces se arrastran como archivo por defecto: lo evita.
    const dragstart = (e: DragEvent) => e.preventDefault();

    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("click", click, true);
    el.addEventListener("dragstart", dragstart);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("click", click, true);
      el.removeEventListener("dragstart", dragstart);
    };
  }, [ref]);
};

/** Desplaza el contenedor lo justo para que se vea el hijo `index` (sin mover la página). */
export const scrollChildIntoView = (container: HTMLElement | null, index: number) => {
  const child = container?.children[index] as HTMLElement | undefined;
  if (!container || !child) return;
  const left = child.offsetLeft - container.offsetLeft;
  const right = left + child.offsetWidth;
  if (left < container.scrollLeft) container.scrollTo({ left: left - 8, behavior: "smooth" });
  else if (right > container.scrollLeft + container.clientWidth)
    container.scrollTo({ left: right - container.clientWidth + 8, behavior: "smooth" });
};
