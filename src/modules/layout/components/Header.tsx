import { type FormEvent, useState } from "react";

import heartIcon from "@/assets/icons/icon-heart.svg";
import searchIcon from "@/assets/icons/icon-magnifying-glass.svg";
import { ButtonLink } from "@/shared/ui/Button";
import { Logo } from "@/shared/ui/Logo";
import { useSession } from "@/shared/session/SessionContext";
import { rememberRedirect, routes, sellUrl } from "@/shared/lib/links";
import { linkHandler, navigate, pageUrl } from "@/shared/lib/router";

import { useFavorites } from "@/modules/favorites";

/**
 * Navegación del Header v3.1 (606:806). "Subastas" y "Contáctanos" son vistas de
 * esta misma app; "Vender" abre WhatsApp de atención.
 * PENDIENTE: "Nosotros" no tiene página todavía; mientras tanto lleva a "Cómo funciona".
 */
const NAV: { label: string; href: string; internal?: boolean; external?: boolean }[] = [
  { label: "Subastas", href: pageUrl("auctions"), internal: true },
  { label: "Vender", href: sellUrl(), external: true },
  { label: "Nosotros", href: pageUrl("home", undefined, "how-it-works"), internal: true },
  { label: "Contáctanos", href: pageUrl("contact"), internal: true },
];

/**
 * Header v3.1 (606:806): logo, navegación, buscador y acceso.
 * Sin onSearch (listado de subastas aparte), la búsqueda lleva al listado con ?q=.
 */
export const Header = ({ onSearch, initialSearch = "" }: { onSearch?: (text: string) => void; initialSearch?: string }) => {
  const { user, loading } = useSession();
  // Vehículos y lotes seguidos.
  const favoritesCount = useFavorites().count;
  const [text, setText] = useState(initialSearch);
  // Si la página cambia la búsqueda (p. ej. al quitar el chip), el campo la sigue.
  const [lastInitial, setLastInitial] = useState(initialSearch);
  if (lastInitial !== initialSearch) {
    setLastInitial(initialSearch);
    setText(initialSearch);
  }

  const search = (value: string) => {
    if (onSearch) onSearch(value);
    else if (value) navigate(pageUrl("auctions", { q: value }));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    search(text.trim());
  };

  const firstName = user?.full_name?.split(" ")[0];

  return (
    <header className="sticky top-0 z-40 border-b border-border-dark bg-bg-dark">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-4 gap-y-3 px-5 py-3 md:py-4 lg:flex-nowrap lg:px-[104px]">
        <div className="flex items-center gap-12">
          <a href={pageUrl("home")} onClick={linkHandler(pageUrl("home"))} aria-label="Me lo llevo, inicio">
            <span className="md:hidden">
              <Logo width={128} />
            </span>
            <span className="hidden md:block">
              <Logo />
            </span>
          </a>
          <nav className="hidden items-center gap-7 whitespace-nowrap text-label-m text-text-on-dark md:flex" aria-label="Principal">
            {NAV.map(item => (
              <a
                key={item.label}
                href={item.href}
                onClick={item.internal ? linkHandler(item.href) : undefined}
                target={item.external ? "_blank" : undefined}
                rel={item.external ? "noopener noreferrer" : undefined}
                className="transition-colors hover:text-info-teal"
              >
                {item.label}
              </a>
            ))}
            {favoritesCount > 0 && (
              <a
                href={pageUrl("home", undefined, "favorites")}
                onClick={linkHandler(pageUrl("home", undefined, "favorites"))}
                aria-label={`Mis favoritos (${favoritesCount})`}
                title="Mis favoritos"
                className="relative flex items-center transition-transform hover:scale-110"
              >
                <img alt="" src={heartIcon} className="size-5 brightness-0 invert" />
                <span className="absolute -right-2.5 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-action-primary px-1 text-[10px] font-bold leading-none text-white">
                  {favoritesCount}
                </span>
              </a>
            )}
          </nav>
        </div>

        <div className="flex items-center justify-end gap-3 sm:gap-4">
          <form role="search" onSubmit={submit} className="hidden w-[219px] sm:block">
            <label className="flex h-[41px] items-center gap-2 rounded-lg border border-border-dark bg-surface-dark-2 px-3 focus-within:border-text-on-dark-muted">
              <img alt="" src={searchIcon} className="size-[18px]" />
              <span className="sr-only">Buscar vehículos</span>
              <input
                type="search"
                value={text}
                onChange={e => {
                  setText(e.target.value);
                  if (!e.target.value) onSearch?.("");
                }}
                placeholder="Marca, modelo o placa"
                className="w-full bg-transparent text-sm leading-5 text-text-on-dark placeholder:text-text-on-dark-muted focus:outline-none"
              />
            </label>
          </form>
          {!loading && user ? (
            <ButtonLink variant="onDark" href={routes.myAccount}>
              {firstName ? `Hola, ${firstName}` : "Mi cuenta"}
            </ButtonLink>
          ) : (
            <>
              <a
                href={routes.login}
                onClick={rememberDetail}
                className="text-label-m whitespace-nowrap text-text-on-dark hover:text-info-teal max-sm:text-sm"
              >
                Ingresar
              </a>
              <ButtonLink variant="onDark" href={routes.register} onClick={rememberDetail} className="max-sm:px-3 max-sm:py-2">
                Registrarme
              </ButtonLink>
            </>
          )}
        </div>

        <form role="search" onSubmit={submit} className="w-full sm:hidden">
          <label className="flex h-10 items-center gap-2 rounded-lg border border-border-dark bg-surface-dark-2 px-3">
            <img alt="" src={searchIcon} className="size-[18px]" />
            <span className="sr-only">Buscar vehículos</span>
            <input
              type="search"
              value={text}
              onChange={e => {
                setText(e.target.value);
                if (!e.target.value) onSearch?.("");
              }}
              placeholder="Marca, modelo o placa"
              className="w-full bg-transparent text-sm text-text-on-dark placeholder:text-text-on-dark-muted focus:outline-none"
            />
          </label>
        </form>
      </div>
    </header>
  );
};

/** En el detalle de un vehículo o lote, volver a esa página después de ingresar. */
const rememberDetail = () => {
  const { pathname, search, hash } = window.location;
  if (/\/(vehicles|lots)\/[^/]+\/?$/.test(pathname)) rememberRedirect(`${pathname}${search}${hash}`);
};
