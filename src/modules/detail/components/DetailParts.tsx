import { categoryColor } from "@/shared/lib/categoryColors";
import { type ReactNode, useEffect } from "react";

import { Button, ButtonLink } from "@/shared/ui/Button";
import { LineIcon, type LineIconName } from "@/shared/ui/LineIcon";
import { useSession } from "@/shared/session/SessionContext";
import { useNow } from "@/shared/hooks/useNow";
import { formatCount, plural } from "@/shared/lib/format";
import { mainAppUrl, rememberRedirect, routes } from "@/shared/lib/links";
import { fromPublicId } from "@/shared/lib/publicId";
import type { Partner } from "@/shared/lib/partners";
import { linkHandler, pageUrl } from "@/shared/lib/router";
import type { AuctionInfo } from "@/shared/api/types/landing";

import { auctionClock, currentPath } from "../detail";

/** Contenedor de la página de detalle: mismo ancho que el resto de la landing. */
export const DetailContainer = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`mx-auto w-full max-w-[1232px] ${className}`}>{children}</div>
);

/** Tarjeta blanca de la columna izquierda ("FICHA TÉCNICA", "DOCUMENTOS", …). */
export const SectionCard = ({
  id,
  icon,
  title,
  aside,
  children,
}: {
  id?: string;
  icon: LineIconName;
  title: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) => (
  <section
    id={id}
    aria-labelledby={id ? `${id}-title` : undefined}
    className="scroll-mt-24 rounded-xl border border-border-light bg-surface-light p-5 shadow-card md:p-7"
  >
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h2
        id={id ? `${id}-title` : undefined}
        className="flex items-center gap-2 font-display text-[26px] leading-7 tracking-[0.3px] text-text-primary"
      >
        <LineIcon name={icon} size={22} className="shrink-0 text-action-primary" />
        {title}
      </h2>
      {aside}
    </div>
    {children}
  </section>
);

/** Fila etiqueta / valor (ficha técnica y condiciones). */
export const InfoRows = ({ rows, columns = 2 }: { rows: [string, ReactNode][]; columns?: 1 | 2 }) => (
  <dl className={`grid gap-x-8 ${columns === 2 ? "sm:grid-cols-2" : ""}`}>
    {rows.map(([label, value]) => (
      <div key={label} className="flex items-baseline justify-between gap-4 border-b border-border-light py-3">
        <dt className="text-sm text-text-tertiary">{label}</dt>
        <dd className="text-right text-sm font-semibold text-text-primary">{value}</dd>
      </div>
    ))}
  </dl>
);

export const Breadcrumb = ({ items }: { items: { label: string; href?: string; internal?: boolean }[] }) => (
  <nav aria-label="Migas de pan" className="text-[13px] text-text-tertiary">
    <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
      {items.map((item, i) => {
        const last = i === items.length - 1;
        return (
          <li key={`${item.label}-${i}`} className="flex items-center gap-1.5">
            {item.href && !last ? (
              <a
                href={item.href}
                onClick={item.internal ? linkHandler(item.href) : undefined}
                className="transition-colors hover:text-text-primary hover:underline"
              >
                {item.label}
              </a>
            ) : (
              <span aria-current={last ? "page" : undefined} className={last ? "font-medium text-text-primary" : ""}>
                {item.label}
              </span>
            )}
            {!last && <span aria-hidden>/</span>}
          </li>
        );
      })}
    </ol>
  </nav>
);

export const Chip = ({ children, className = "bg-surface-light-2 text-text-secondary" }: { children: ReactNode; className?: string }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-medium leading-[18px] whitespace-nowrap ${className}`}>
    {children}
  </span>
);

/** "Abre en 1d 12h 26m 32s" / "Cierra en …" con el color de la categoría, o "Subasta finalizada" (gris). */
export const StatusChip = ({ auction }: { auction: AuctionInfo }) => {
  const now = useNow();
  const clock = auctionClock(auction, now);
  if (clock.phase === "ended") {
    return <Chip className="bg-[#e4e4e4] text-text-secondary">Subasta finalizada</Chip>;
  }
  const opens = clock.phase === "opens";
  return (
    <Chip className={`${categoryColor(auction.category_id).solid} text-white`}>
      <LineIcon name="clock" size={14} strokeWidth={2.2} />
      <span role="timer" aria-live="off" className="tabular-nums">
        {opens ? "Abre en" : "Cierra en"} {clock.label}
      </span>
    </Chip>
  );
};

export const PartnerChip = ({ partner }: { partner: Partner }) => (
  <Chip className="bg-text-primary text-white">
    En alianza con <span className="font-semibold">{partner.name}</span>
  </Chip>
);

/**
 * Título, "Seguir" / "Compartir" y la línea de vistas, seguidores y comentarios.
 */
export const TitleBar = ({
  title,
  liked,
  likes,
  views,
  comments,
  onToggleLike,
  onShare,
  copied,
}: {
  title: string;
  liked: boolean;
  likes: number;
  views: number;
  comments: number;
  onToggleLike: () => void;
  onShare: () => void;
  copied: boolean;
}) => (
  <div className="flex flex-col gap-3">
    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <h1 className="font-display text-[40px] leading-[40px] tracking-[0.4px] text-text-primary uppercase md:text-[56px] md:leading-[56px]">
        {title}
      </h1>
      <div className="relative flex shrink-0 gap-2.5">
        <button
          type="button"
          onClick={onToggleLike}
          aria-pressed={liked}
          className={`inline-flex items-center gap-2 rounded-lg border-[1.5px] px-4 py-2.5 text-label-m transition-colors ${
            liked
              ? "border-action-primary bg-action-primary text-white hover:bg-action-primary-hover"
              : "border-text-primary text-text-primary hover:bg-text-primary hover:text-white"
          }`}
        >
          <LineIcon
            key={liked ? "on" : "off"}
            name="heart"
            size={18}
            fill={liked ? "currentColor" : "none"}
            className={liked ? "motion-safe:animate-heart-pop" : ""}
          />
          {liked ? "Siguiendo" : "Seguir"}
        </button>
        <button
          type="button"
          onClick={onShare}
          className="inline-flex items-center gap-2 rounded-lg border-[1.5px] border-text-primary px-4 py-2.5 text-label-m text-text-primary transition-colors hover:bg-text-primary hover:text-white"
        >
          <LineIcon name="share" size={18} />
          Compartir
        </button>
        <span
          role="status"
          className={`pointer-events-none absolute right-0 top-[calc(100%+8px)] z-10 rounded-lg bg-text-primary px-3 py-1.5 text-caption whitespace-nowrap text-white shadow-lg transition-opacity ${
            copied ? "opacity-100" : "opacity-0"
          }`}
        >
          {copied ? "Enlace copiado" : ""}
        </span>
      </div>
    </div>
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-text-tertiary">
      <span>
        {formatCount(views)} {plural(views, "persona lo ha visto", "personas lo han visto")}
      </span>
      <span aria-hidden>·</span>
      <span>
        {formatCount(likes)} lo {plural(likes, "sigue", "siguen")}
      </span>
      <span aria-hidden>·</span>
      <a href="#questions" className="underline-offset-2 hover:text-text-primary hover:underline">
        {formatCount(comments)} {plural(comments, "comentario", "comentarios")}
      </a>
    </p>
  </div>
);

/** "Ingresar" y "Registrarme" del front principal; guardan esta URL para volver después del login. */
export const LoginButtons = ({ dark = false, className = "" }: { dark?: boolean; className?: string }) => {
  const remember = () => rememberRedirect(currentPath());
  return (
    <div className={`flex flex-wrap gap-2.5 ${className}`}>
      <ButtonLink
        variant={dark ? "onDark" : "secondary"}
        href={routes.login}
        onClick={remember}
        className="!px-4 !py-2.5"
      >
        Ingresar
      </ButtonLink>
      <ButtonLink variant="primary" href={routes.register} onClick={remember} className="!px-4 !py-2.5">
        Registrarme
      </ButtonLink>
    </div>
  );
};

/* ---------- estados de la página ---------- */

const Bone = ({ className }: { className: string }) => <div className={`rounded-lg bg-[#e7e7e7] ${className}`} />;

export const DetailSkeleton = () => (
  <DetailContainer className="animate-pulse px-5 py-8 md:px-0">
    <span className="sr-only" role="status">
      Cargando…
    </span>
    <Bone className="h-4 w-72" />
    <div className="mt-5 flex gap-2">
      <Bone className="h-7 w-44 rounded-full" />
      <Bone className="h-7 w-28 rounded-full" />
    </div>
    <Bone className="mt-5 h-12 w-3/4 md:w-1/2" />
    <div className="mt-6 grid gap-3 lg:grid-cols-[2fr_1fr]">
      <Bone className="aspect-[16/10] w-full" />
      <div className="hidden grid-cols-2 gap-3 lg:grid">
        {[0, 1, 2, 3].map(i => (
          <Bone key={i} className="h-full w-full" />
        ))}
      </div>
    </div>
    <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="flex flex-col gap-6">
        <Bone className="h-72 w-full" />
        <Bone className="h-48 w-full" />
      </div>
      <Bone className="h-96 w-full" />
    </div>
  </DetailContainer>
);

export const DetailMessage = ({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action: ReactNode;
}) => (
  <DetailContainer className="px-5 py-20 md:px-0 md:py-28">
    <div className="mx-auto flex max-w-[520px] flex-col items-center gap-4 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-surface-light-2 text-text-tertiary">
        <LineIcon name="search" size={30} />
      </span>
      <h1 className="font-display text-[40px] leading-[42px] tracking-[0.4px] text-text-primary">{title}</h1>
      <p className="text-base leading-6 text-text-secondary">{text}</p>
      <div className="mt-2">{action}</div>
    </div>
  </DetailContainer>
);

/**
 * La landing solo muestra lo público (subasta pública en curso o programada). Con
 * sesión, un detalle que no está aquí (subasta privada, finalizada, en adjudicación)
 * se abre en el front principal, que sí lo muestra a quien participa.
 */
export const NotFound = ({ what, code }: { what: "vehicle" | "lot"; code?: string }) => {
  const { isAuthenticated, loading } = useSession();
  const classic =
    code && fromPublicId(code) != null
      ? mainAppUrl(`/users/auctions/${what}/details/${encodeURIComponent(code)}?vista=clasico`)
      : undefined;
  const redirecting = Boolean(classic && isAuthenticated);
  useEffect(() => {
    if (redirecting && classic) window.location.replace(classic);
  }, [redirecting, classic]);
  if (loading || redirecting) return <DetailSkeleton />;
  return <NotFoundMessage what={what} />;
};

const NotFoundMessage = ({ what }: { what: "vehicle" | "lot" }) => (
  <DetailMessage
    title={what === "vehicle" ? "Este vehículo ya no está disponible" : "Este lote ya no está disponible"}
    text="Puede que la subasta haya terminado o que el enlace no sea correcto. Mira los vehículos que están en subasta ahora."
    action={
      <ButtonLink variant="primary" href={pageUrl("auctions")} onClick={linkHandler(pageUrl("auctions"))}>
        Ver subastas activas
      </ButtonLink>
    }
  />
);

export const LoadError = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <DetailMessage
    title="No pudimos cargar la información"
    text={`${message} Revisa tu conexión e intenta de nuevo.`}
    action={
      <Button variant="primary" onClick={onRetry}>
        Reintentar
      </Button>
    }
  />
);
