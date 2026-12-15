import { type FormEvent, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { Button, ButtonLink } from "@/components/ui/Button";
import { LineIcon } from "@/components/ui/LineIcon";
import { Footer, WhatsappFab } from "@/features/landing/sections/Footer";
import { Header } from "@/features/landing/sections/Header";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { whatsappUrl } from "@/lib/links";
import { linkHandler, pageUrl, queryParam } from "@/lib/router";

import { FaqAccordion } from "./FaqAccordion";
import { FAQ_QUICK_SEARCHES, FAQ_TOPICS, type FaqTopic } from "./faqs";
import { searchFaqs } from "./search";

/** Distancia que deja el header fijo al bajar a una sección (scroll-mt y observador). */
const SECTION_OFFSET = 100;

/**
 * La búsqueda vive en ?q= para poder compartirla. Se reemplaza la entrada del
 * historial: escribir no debe llenar el botón "atrás".
 */
const useUrlQuery = () => {
  const [query, setQuery] = useState(() => queryParam("q") ?? "");
  useEffect(() => {
    const url = new URL(window.location.href);
    const q = query.trim();
    if (q) url.searchParams.set("q", q);
    else url.searchParams.delete("q");
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
  }, [query]);
  return [query, setQuery] as const;
};

/**
 * Tema activo según el scroll: la última sección cuyo inicio ya pasó bajo el header.
 * Se calcula por posición (una vez por frame) para que siempre haya uno activo.
 * Mientras dura un desplazamiento hecho desde el índice (`lockUntilScrollEnd`), el
 * tema queda fijo en el elegido: así el resaltado no salta por los temas intermedios.
 */
const useActiveTopic = (ids: string[]) => {
  const [active, setActive] = useState(ids[0]);
  const locked = useRef(false);
  const key = ids.join(",");

  useEffect(() => {
    const list = key ? key.split(",") : [];
    let frame = 0;
    const update = () => {
      frame = 0;
      if (locked.current || !list.length) return;
      const line = SECTION_OFFSET + 24;
      let current = list[0];
      for (const id of list) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      // Al final de la página, el último tema aunque su sección no alcance la línea.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        current = list[list.length - 1];
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [key]);

  const lockUntilScrollEnd = useCallback(() => {
    locked.current = true;
    let timer = 0;
    // scrollend no existe en Safari antiguo: se libera también tras 150 ms sin scroll.
    const release = () => {
      locked.current = false;
      clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("scrollend", release);
    };
    const onScroll = () => {
      clearTimeout(timer);
      timer = window.setTimeout(release, 150);
    };
    timer = window.setTimeout(release, 1000); // por si el destino ya estaba en pantalla
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scrollend", release, { once: true });
  }, []);

  return [active, setActive, lockUntilScrollEnd] as const;
};

/** Preguntas frecuentes v3.1 / Desktop: buscador, índice de temas y acordeones por tema. */
export const FaqPage = () => {
  useDocumentTitle("Preguntas frecuentes | Me lo llevo");
  const [query, setQuery] = useUrlQuery();
  const [draft, setDraft] = useState(query);
  const inputRef = useRef<HTMLInputElement>(null);

  const topics = useMemo(() => searchFaqs(FAQ_TOPICS, query), [query]);
  const [active, setActive, lockUntilScrollEnd] = useActiveTopic(topics.map(t => t.id));
  const searching = query.trim().length > 0;

  // Al entrar con #tema (p. ej. desde "Ver guía completa") se baja a esa sección.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
  }, []);

  const search = (value: string) => {
    setDraft(value);
    setQuery(value);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    search(draft.trim());
  };

  const goTo = (id: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setActive(id);
    lockUntilScrollEnd();
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.search}#${id}`);
  };

  return (
    <>
      <Header />
      <main>
        <section className="relative isolate overflow-hidden bg-gradient-to-r from-[#7a0a0f] via-[#2a0306] to-black px-5 py-14 md:flex md:h-[440px] md:items-center md:py-0">
          <TireGraphic />
          <div className="mx-auto flex w-full max-w-[760px] flex-col items-center gap-4 text-center">
            <p className="text-overline tracking-[2px] text-white/70">Centro de ayuda</p>
            <h1 className="font-display text-[40px] leading-[42px] tracking-[0.5px] text-white md:text-[52px] md:leading-[54px]">
              Preguntas frecuentes
            </h1>
            <p className="text-base leading-6 text-white/80 md:text-lg">
              Encuentra respuestas sobre registro, subastas, pagos y entrega.
            </p>
            <form role="search" onSubmit={submit} className="mt-3 w-full max-w-[680px]">
              <label className="flex h-14 items-center gap-3 rounded-lg bg-surface-light py-1.5 pr-1.5 pl-4 shadow-card focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-white">
                <LineIcon name="search" size={20} className="shrink-0 text-text-tertiary" />
                <span className="sr-only">Buscar en preguntas frecuentes</span>
                <input
                  ref={inputRef}
                  type="search"
                  value={draft}
                  onChange={e => {
                    setDraft(e.target.value);
                    // Borrar el campo vuelve a mostrar todo sin tener que enviar.
                    if (!e.target.value) setQuery("");
                  }}
                  placeholder="Busca tu pregunta: garantía, traspaso, pagos…"
                  className="min-w-0 flex-1 bg-transparent text-[15px] text-text-primary placeholder:text-text-tertiary focus:outline-none"
                />
                <Button type="submit" variant="primary" className="h-full py-0 max-sm:px-4">
                  Buscar
                </Button>
              </label>
            </form>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="text-[13px] text-white/70">Búsquedas frecuentes:</span>
              {FAQ_QUICK_SEARCHES.map(chip => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => search(chip)}
                  aria-pressed={query === chip}
                  className={`rounded-full border px-3 py-1 text-[13px] leading-5 transition-colors ${
                    query === chip
                      ? "border-white bg-white text-text-primary"
                      : "border-white/70 text-white hover:bg-white/10"
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        </section>

        <div className="bg-bg-light px-5 pt-8 pb-16 md:px-[104px] md:pt-14 md:pb-20">
          <div className="mx-auto max-w-[1232px]">
            {topics.length === 0 ? (
              <NoResults
                query={query}
                onClear={() => {
                  search("");
                  inputRef.current?.focus();
                }}
              />
            ) : (
              <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-12">
                <TopicsNav topics={topics} active={active} goTo={goTo} />
                <div className="flex min-w-0 flex-1 flex-col gap-12 lg:max-w-[888px]">
                  {searching && (
                    <p className="text-sm text-text-secondary" role="status">
                      {resultsLabel(topics, query)}{" "}
                      <button type="button" onClick={() => search("")} className="font-medium text-action-primary hover:underline">
                        Ver todas
                      </button>
                    </p>
                  )}
                  {topics.map(topic => (
                    <section
                      key={topic.id}
                      id={topic.id}
                      aria-labelledby={`${topic.id}-title`}
                      className="flex flex-col gap-5"
                      style={{ scrollMarginTop: SECTION_OFFSET }}
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-light text-action-primary shadow-card">
                          <LineIcon name={topic.icon} size={22} />
                        </span>
                        <h2
                          id={`${topic.id}-title`}
                          className="font-display text-[28px] leading-[30px] tracking-[0.3px] text-text-primary uppercase md:text-[32px] md:leading-[34px]"
                        >
                          {topic.title}
                        </h2>
                      </div>
                      {/* Al buscar se abren todas las coincidencias; sin búsqueda, la primera del tema. */}
                      <FaqAccordion
                        key={query}
                        items={topic.items}
                        defaultOpen={searching ? topic.items.map((_, i) => i) : [0]}
                      />
                    </section>
                  ))}
                </div>
              </div>
            )}

            <HelpPanel />
          </div>
        </div>
      </main>
      <Footer />
      <WhatsappFab />
    </>
  );
};

const resultsLabel = (topics: FaqTopic[], query: string) => {
  const n = topics.reduce((sum, t) => sum + t.items.length, 0);
  return `${n} ${n === 1 ? "pregunta" : "preguntas"} para “${query.trim()}”.`;
};

/** Índice de temas: tarjeta fija a la izquierda en escritorio, chips deslizables en celular. */
const TopicsNav = ({
  topics,
  active,
  goTo,
}: {
  topics: FaqTopic[];
  active: string;
  goTo: (id: string) => (e: React.MouseEvent<HTMLAnchorElement>) => void;
}) => {
  const chipsRef = useRef<HTMLUListElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [marker, setMarker] = useState<{ top: number; height: number } | null>(null);

  // Fondo del tema activo: una sola pieza que se desliza al nuevo tema en vez de
  // apagarse en uno y encenderse en otro.
  useLayoutEffect(() => {
    const item = listRef.current?.querySelector<HTMLElement>(`[data-topic="${active}"]`);
    setMarker(item ? { top: item.offsetTop, height: item.offsetHeight } : null);
  }, [active, topics]);

  // En celular la fila de chips sigue al tema activo (solo scroll horizontal, sin mover la página).
  useEffect(() => {
    const list = chipsRef.current;
    const chip = list?.querySelector<HTMLElement>(`[data-topic="${active}"]`);
    if (!list || !chip || list.offsetParent === null) return;
    list.scrollTo({ left: chip.offsetLeft - 20, behavior: "smooth" });
  }, [active]);

  return (
    <nav aria-label="Temas" className="lg:sticky lg:top-[100px] lg:w-[296px] lg:shrink-0">
      <ul ref={chipsRef} className="scrollbar-none relative -mx-5 flex gap-2 overflow-x-auto px-5 lg:hidden">
        {topics.map(t => (
          <li key={t.id} data-topic={t.id} className="shrink-0">
            <a
              href={`#${t.id}`}
              onClick={goTo(t.id)}
              aria-current={active === t.id ? "true" : undefined}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] whitespace-nowrap ${
                active === t.id
                  ? "border-text-primary bg-text-primary text-white"
                  : "border-[#d4d4d4] bg-surface-light text-text-secondary"
              }`}
            >
              <LineIcon name={t.icon} size={16} />
              {t.title}
            </a>
          </li>
        ))}
      </ul>
      <div className="hidden rounded-xl bg-surface-light p-4 shadow-card lg:block">
        <p className="px-3 pt-1 pb-3 text-overline text-text-tertiary">Temas</p>
        <ul ref={listRef} className="relative flex flex-col gap-0.5">
          {marker && (
            <li
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 rounded-lg bg-surface-light-2 transition-[transform,height] duration-300 ease-out motion-reduce:transition-none"
              style={{ transform: `translateY(${marker.top}px)`, height: marker.height }}
            />
          )}
          {topics.map(t => {
            const isActive = active === t.id;
            return (
              <li key={t.id} data-topic={t.id} className="relative">
                <a
                  href={`#${t.id}`}
                  onClick={goTo(t.id)}
                  aria-current={isActive ? "true" : undefined}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[14px] leading-5 transition-colors duration-300 ${
                    isActive ? "text-text-primary [text-shadow:0_0_0.6px_currentColor]" : "text-text-secondary hover:bg-bg-light/70"
                  }`}
                >
                  <LineIcon
                    name={t.icon}
                    size={18}
                    className={`shrink-0 transition-colors duration-300 ${isActive ? "text-action-primary" : "text-text-tertiary"}`}
                  />
                  <span className="flex-1">{t.title}</span>
                  <span className="text-[13px] font-normal text-text-tertiary tabular-nums">{t.items.length}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
};

const NoResults = ({ query, onClear }: { query: string; onClear: () => void }) => (
  <div role="status" className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border-light bg-surface-light px-6 py-14 text-center">
    <p className="text-lg font-medium text-text-primary">No encontramos preguntas para “{query.trim()}”</p>
    <p className="text-sm text-text-secondary">
      Prueba con otras palabras,{" "}
      <button type="button" onClick={onClear} className="font-medium text-action-primary hover:underline">
        mira todas las preguntas
      </button>{" "}
      o{" "}
      <a href={pageUrl("contact")} onClick={linkHandler(pageUrl("contact"))} className="font-medium text-action-primary hover:underline">
        escríbenos en Contáctanos
      </a>
      .
    </p>
  </div>
);

/** "¿No encontraste tu respuesta?": panel negro con WhatsApp y enlace a Contáctanos. */
const HelpPanel = () => (
  <section className="mt-16 flex flex-col gap-6 rounded-2xl bg-bg-dark px-6 py-8 md:min-h-[206px] md:px-12 lg:flex-row lg:items-center lg:justify-between">
    <div className="flex max-w-[640px] flex-col gap-3">
      <h2 className="font-display text-[34px] leading-[36px] tracking-[0.4px] text-white md:text-[40px] md:leading-[42px]">
        ¿No encontraste tu respuesta?
      </h2>
      <p className="text-[15px] leading-[22px] text-white/70">
        Escríbenos por WhatsApp, llámanos al (601) 742 9019 o envíanos un correo a servicioalcliente@melollevo.com.co.
      </p>
    </div>
    <div className="flex flex-col gap-3 sm:flex-row">
      <a
        href={whatsappUrl("Hola, tengo una pregunta sobre Me lo llevo.")}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-whatsapp px-6 py-4 text-label-m whitespace-nowrap text-text-primary transition-[filter] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp"
      >
        Escribir por WhatsApp
        <LineIcon name="arrowRight" size={18} />
      </a>
      <ButtonLink variant="onDark" href={pageUrl("contact")} onClick={linkHandler(pageUrl("contact"))} className="py-4">
        Ir a Contáctanos
      </ButtonLink>
    </div>
  </section>
);

/** Rin decorativo del hero (aproximación en SVG del gráfico de Figma), cortado a la derecha. */
const TireGraphic = () => (
  <svg
    aria-hidden
    viewBox="0 0 400 400"
    className="pointer-events-none absolute top-1/2 -right-40 -z-10 size-[560px] -translate-y-1/2 text-[#b3121c] opacity-30 max-md:-right-64 md:-right-24"
    fill="none"
    stroke="currentColor"
  >
    <circle cx="200" cy="200" r="190" strokeWidth="22" />
    <circle cx="200" cy="200" r="150" strokeWidth="4" />
    <circle cx="200" cy="200" r="40" strokeWidth="14" />
    <circle cx="200" cy="200" r="12" fill="currentColor" />
    {Array.from({ length: 10 }, (_, i) => (
      <path key={i} d="M200 160V54" strokeWidth="14" strokeLinecap="round" transform={`rotate(${i * 36} 200 200)`} />
    ))}
  </svg>
);
