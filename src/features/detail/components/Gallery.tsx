import { useCallback, useEffect, useRef, useState } from "react";

import { LineIcon } from "@/components/ui/LineIcon";

/** Deslizar con el dedo: izquierda = siguiente, derecha = anterior. */
const useSwipe = (onPrev: () => void, onNext: () => void) => {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent) => {
      const t = e.touches[0];
      start.current = { x: t.clientX, y: t.clientY };
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const s = start.current;
      start.current = null;
      if (!s) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - s.x;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(t.clientY - s.y)) return;
      if (dx < 0) onNext();
      else onPrev();
    },
  };
};

const Placeholder = ({ className = "" }: { className?: string }) => (
  <div className={`flex flex-col items-center justify-center gap-2 bg-surface-light-2 text-text-tertiary ${className}`}>
    <LineIcon name="camera" size={36} />
    <span className="text-sm">Imagen</span>
  </div>
);

const ArrowButton = ({ dir, onClick, large = false }: { dir: "prev" | "next"; onClick: () => void; large?: boolean }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={dir === "next" ? "Foto siguiente" : "Foto anterior"}
    className={`absolute top-1/2 flex -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-black/75 ${
      large ? "size-12" : "size-10"
    } ${dir === "next" ? (large ? "right-4" : "right-3") : large ? "left-4" : "left-3"}`}
  >
    <LineIcon name={dir === "next" ? "caretRight" : "caretLeft"} size={large ? 26 : 22} strokeWidth={2.2} />
  </button>
);

/**
 * Galería del detalle: foto grande con flechas, contador y "Ver las N fotos"; en
 * escritorio, cuadrícula 2×2 a la derecha (la cuarta, oscura, con "+N"). Al hacer
 * clic se abre el visor a pantalla completa.
 */
export const Gallery = ({ photos, alt }: { photos: string[]; alt: string }) => {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  // Estable: el efecto del visor (foco, Esc, bloqueo del scroll) no se repite en cada render.
  const close = useCallback(() => setOpen(null), []);
  const count = photos.length;
  const current = Math.min(index, Math.max(0, count - 1));
  const go = (step: number) => setIndex(i => (i + step + count) % count);
  const swipe = useSwipe(
    () => go(-1),
    () => go(1),
  );

  if (count === 0) {
    return <Placeholder className="aspect-[16/10] w-full rounded-xl lg:aspect-auto lg:h-[420px]" />;
  }

  const thumbs = photos.slice(1, 5);
  const hidden = count - 4;

  return (
    <>
      <div className={`grid gap-3 ${thumbs.length > 0 ? "lg:grid-cols-[2fr_1fr]" : ""}`}>
        <div
          className={`relative aspect-[16/10] overflow-hidden rounded-xl bg-surface-light-2 ${
            thumbs.length > 0 ? "" : "lg:aspect-auto lg:h-[520px]"
          }`}
          {...(count > 1 ? swipe : {})}
        >
          <button
            type="button"
            onClick={() => setOpen(current)}
            className="block size-full cursor-zoom-in"
            aria-label={`Ampliar foto ${current + 1} de ${count}`}
          >
            <img key={photos[current]} alt={`${alt} (foto ${current + 1} de ${count})`} src={photos[current]} className="size-full object-cover" />
          </button>
          {count > 1 && (
            <>
              <ArrowButton dir="prev" onClick={() => go(-1)} />
              <ArrowButton dir="next" onClick={() => go(1)} />
            </>
          )}
          <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1 text-[13px] font-medium text-white tabular-nums">
            {current + 1} / {count}
          </span>
          {count > 1 && (
            <button
              type="button"
              onClick={() => setOpen(current)}
              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-[13px] font-semibold text-text-primary shadow transition-colors hover:bg-white"
            >
              <LineIcon name="expand" size={16} strokeWidth={2} />
              Ver las {count} fotos
            </button>
          )}
        </div>

        {thumbs.length > 0 && (
          <div className="hidden grid-cols-2 grid-rows-2 gap-3 lg:grid">
            {thumbs.map((src, i) => {
              const photoIndex = i + 1;
              const more = i === 3 && hidden > 1;
              return (
                <button
                  key={src + i}
                  type="button"
                  onClick={() => setOpen(photoIndex)}
                  className="group/thumb relative overflow-hidden rounded-xl bg-surface-light-2"
                  aria-label={more ? `Ver todas las fotos (${count})` : `Ver foto ${photoIndex + 1} de ${count}`}
                >
                  <img alt="" src={src} loading="lazy" className="size-full object-cover transition-transform duration-300 group-hover/thumb:scale-105" />
                  {more && (
                    <span className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-black/70 text-white">
                      <span className="font-display text-[34px] leading-none">+{hidden}</span>
                      <span className="text-[13px] font-medium">Ver todas las fotos</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
      {open !== null && <Lightbox photos={photos} alt={alt} start={open} onClose={close} />}
    </>
  );
};

/** Visor a pantalla completa: flechas del teclado, Esc y deslizar en celular. */
const Lightbox = ({ photos, alt, start, onClose }: { photos: string[]; alt: string; start: number; onClose: () => void }) => {
  const [index, setIndex] = useState(start);
  const count = photos.length;
  const go = (step: number) => setIndex(i => (i + step + count) % count);
  const swipe = useSwipe(
    () => go(-1),
    () => go(1),
  );
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") setIndex(i => (i + 1) % count);
      else if (e.key === "ArrowLeft") setIndex(i => (i - 1 + count) % count);
      else if (e.key === "Tab") {
        // El foco no sale del visor (modal): Tab / Shift+Tab dan la vuelta.
        const focusable = [...(dialogRef.current?.querySelectorAll<HTMLElement>("button:not([disabled])") ?? [])];
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;
        const inside = !!active && !!dialogRef.current?.contains(active);
        if (e.shiftKey && (active === first || !inside)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (active === last || !inside)) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    // Al cerrar, el foco vuelve al botón que abrió el visor.
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      opener?.focus({ preventScroll: true });
    };
  }, [count, onClose]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Fotos de ${alt}`}
      className="fixed inset-0 z-[70] flex flex-col bg-black/95"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="flex items-center justify-between px-4 py-3 text-white md:px-6">
        <span className="text-sm font-medium tabular-nums">
          {index + 1} / {count}
        </span>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="flex size-10 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
        >
          <LineIcon name="x" size={22} strokeWidth={2.2} />
        </button>
      </div>
      <div className="relative min-h-0 flex-1" {...swipe}>
        <img
          key={photos[index]}
          alt={`${alt} (foto ${index + 1} de ${count})`}
          src={photos[index]}
          className="absolute inset-0 m-auto max-h-full max-w-full object-contain"
        />
        {count > 1 && (
          <>
            <ArrowButton dir="prev" onClick={() => go(-1)} large />
            <ArrowButton dir="next" onClick={() => go(1)} large />
          </>
        )}
      </div>
      {count > 1 && (
        <div className="scrollbar-none flex gap-2 overflow-x-auto px-4 py-3 md:justify-center">
          {photos.map((src, i) => (
            <button
              key={src + i}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Foto ${i + 1}`}
              aria-current={i === index}
              className={`h-14 w-20 shrink-0 overflow-hidden rounded-md border-2 transition-opacity ${
                i === index ? "border-white opacity-100" : "border-transparent opacity-50 hover:opacity-80"
              }`}
            >
              <img alt="" src={src} loading="lazy" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
