import { type FormEvent, useState } from "react";

import heartIcon from "@/assets/icons/icon-heart.svg";
import searchIcon from "@/assets/icons/icon-magnifying-glass.svg";
import { ButtonLink } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { useSession } from "@/context/SessionContext";
import { routes } from "@/lib/links";

import { useFavorites } from "../hooks/useFavorites";

const NAV = [
  { href: "#eventos", label: "Eventos" },
  { href: "#catalogo", label: "Vehículos" },
  { href: "#como-funciona", label: "Cómo funciona" },
];

/** Header (99:1935): logo, navegación, buscador y acceso. */
export const Header = ({ onSearch }: { onSearch: (text: string) => void }) => {
  const { user, loading } = useSession();
  // Solo vehículos: los lotes favoritos no tienen sección propia.
  const favoritesCount = useFavorites().vehicleIds.length;
  const [text, setText] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSearch(text.trim());
  };

  const firstName = user?.full_name?.split(" ")[0];

  return (
    <header className="sticky top-0 z-40 border-b border-border-dark bg-bg-dark">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-4 gap-y-3 px-5 py-3 md:py-4 lg:flex-nowrap lg:px-[104px]">
        <div className="flex items-center gap-12">
          <a href="#home" aria-label="Me lo llevo, inicio">
            <span className="md:hidden">
              <Logo width={128} />
            </span>
            <span className="hidden md:block">
              <Logo />
            </span>
          </a>
          <nav className="hidden items-center gap-7 whitespace-nowrap text-label-m text-text-on-dark md:flex" aria-label="Principal">
            {NAV.map(item => (
              <a key={item.href} href={item.href} className="transition-colors hover:text-info-teal">
                {item.label}
              </a>
            ))}
            {favoritesCount > 0 && (
              <a
                href="#favoritos"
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

        <div className="flex items-center gap-3 sm:gap-4 lg:w-[606px]">
          <form role="search" onSubmit={submit} className="hidden flex-1 sm:block">
            <label className="flex h-10 items-center gap-2 rounded-lg border border-border-dark bg-surface-dark-2 px-3 focus-within:border-text-on-dark-muted">
              <img alt="" src={searchIcon} className="size-[18px]" />
              <span className="sr-only">Buscar vehículos</span>
              <input
                type="search"
                value={text}
                onChange={e => {
                  setText(e.target.value);
                  if (!e.target.value) onSearch("");
                }}
                placeholder="Marca, modelo o placa"
                className="w-full bg-transparent text-sm text-text-on-dark placeholder:text-text-on-dark-muted focus:outline-none"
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
                className="text-label-m whitespace-nowrap text-text-on-dark hover:text-info-teal max-sm:text-sm"
              >
                Ingresar
              </a>
              <ButtonLink variant="onDark" href={routes.register} className="max-sm:px-3 max-sm:py-2">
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
                if (!e.target.value) onSearch("");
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
