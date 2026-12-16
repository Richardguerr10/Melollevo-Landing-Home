import { type FormEvent, useEffect, useState } from "react";

import { Button, ButtonLink } from "@/shared/ui/Button";
import { LineIcon } from "@/shared/ui/LineIcon";
import { useSession } from "@/shared/session/SessionContext";
import { formatCount, plural } from "@/shared/lib/format";
import { rememberRedirect, routes } from "@/shared/lib/links";
import { LandingApiError, LandingService } from "@/shared/api/landing.service";
import type { LandingTarget, QuestionItem, QuestionSort } from "@/shared/api/types/landing";

import { currentPath, initials, relativeTime } from "../detail";
import { SectionCard } from "./DetailParts";

const MAX_LENGTH = 1000;
const FIRST_PAGE = 3;
const MORE_PAGE = 20;

interface Page {
  key: string;
  items: QuestionItem[];
  total: number;
  comments: number;
  /** El servidor ya no tiene más hilos (página corta), aunque `total` diga otra cosa. */
  exhausted?: boolean;
  error?: string;
}

const mapItem = (items: QuestionItem[], id: number, fn: (item: QuestionItem) => QuestionItem): QuestionItem[] =>
  items.map(item =>
    item.id === id ? fn(item) : item.replies?.length ? { ...item, replies: mapItem(item.replies, id, fn) } : item,
  );

const loginHref = () => {
  rememberRedirect(`${currentPath()}#questions`);
};

/** "Inicia sesión para …" con el botón "Ingresar" del front principal. */
const LoginPrompt = ({ text, compact = false }: { text: string; compact?: boolean }) => (
  <div
    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-light-2 ${compact ? "px-4 py-3" : "p-4 md:p-5"}`}
  >
    <p className="flex items-center gap-2 text-sm text-text-secondary">
      <LineIcon name="lock" size={16} />
      {text}
    </p>
    <ButtonLink variant="secondary" href={routes.login} onClick={loginHref} className="!px-4 !py-2">
      Ingresar
    </ButtonLink>
  </div>
);

/** Campo de texto con contador (pregunta principal y respuestas). */
const Composer = ({
  placeholder,
  submitLabel,
  sending,
  error,
  onSubmit,
  onCancel,
  autoFocus,
}: {
  placeholder: string;
  submitLabel: string;
  sending: boolean;
  error?: string;
  /** Devuelve true si se publicó: entonces se limpia el campo. */
  onSubmit: (body: string) => Promise<boolean>;
  onCancel?: () => void;
  autoFocus?: boolean;
}) => {
  const [text, setText] = useState("");
  const body = text.trim();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!body || sending) return;
    if (await onSubmit(body)) setText("");
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <textarea
        value={text}
        onChange={e => setText(e.target.value.slice(0, MAX_LENGTH))}
        maxLength={MAX_LENGTH}
        rows={3}
        placeholder={placeholder}
        disabled={sending}
        autoFocus={autoFocus}
        aria-invalid={!!error}
        className="w-full resize-y rounded-lg border border-border-light bg-surface-light px-3.5 py-3 text-[15px] leading-6 text-text-primary placeholder:text-text-tertiary focus:border-text-secondary focus:outline-none disabled:opacity-60"
      />
      {error && (
        <p role="alert" className="text-[13px] text-action-primary">
          {error}
        </p>
      )}
      <div className="flex items-center justify-between gap-3">
        <span className="text-caption text-text-tertiary tabular-nums">
          {text.length} / {MAX_LENGTH}
        </span>
        <div className="flex gap-2">
          {onCancel && (
            <Button variant="tertiary" onClick={onCancel} disabled={sending} className="!px-4 !py-2">
              Cancelar
            </Button>
          )}
          <Button type="submit" variant="primary" disabled={!body || sending} className="!px-5 !py-2.5">
            {sending ? "Publicando…" : submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
};

const VerifiedIcon = () => (
  <svg aria-label="Cuenta verificada" role="img" width="16" height="16" viewBox="0 0 24 24" className="shrink-0">
    <path
      fill="#1d9bf0"
      d="M12 1.5l2.4 1.8 3-.2 1 2.8 2.6 1.5-.6 2.9 1.2 2.7-2 2.2-.2 3-2.9.7-1.7 2.5-2.8-1-2.8 1-1.7-2.5-2.9-.7-.2-3-2-2.2 1.2-2.7-.6-2.9 2.6-1.5 1-2.8 3 .2z"
    />
    <path d="m8 12.2 2.7 2.7L16.2 9.4" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Avatar = ({ item }: { item: QuestionItem }) =>
  item.official ? (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-action-primary font-display text-[17px] leading-none text-white">
      ML
    </span>
  ) : (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-light-2 text-[13px] font-semibold text-text-secondary">
      {initials(item.author_name)}
    </span>
  );

const TypingIndicator = () => (
  <div className="flex gap-3 pl-6 md:pl-12" role="status">
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-action-primary font-display text-[17px] leading-none text-white">
      ML
    </span>
    <div className="flex items-center gap-2 rounded-xl bg-surface-light-2 px-4 py-2.5 text-sm text-text-secondary">
      <span className="font-semibold text-text-primary">Melollevo</span> está respondiendo
      <span className="flex gap-1" aria-hidden>
        {[0, 150, 300].map(d => (
          <span key={d} className="size-1.5 animate-bounce rounded-full bg-text-tertiary" style={{ animationDelay: `${d}ms` }} />
        ))}
      </span>
    </div>
  </div>
);

/**
 * "PREGUNTAS Y COMENTARIOS": hilos con respuestas (las oficiales del chatbot de
 * Melollevo van con insignia), orden por recientes o útiles, "Útil" y "Responder".
 */
export const QuestionsCard = ({
  target,
  code,
  initialComments,
}: {
  target: LandingTarget;
  code: string;
  initialComments: number;
}) => {
  const { isAuthenticated, loading: sessionLoading } = useSession();
  const [sort, setSort] = useState<QuestionSort>("recent");
  const [reload, setReload] = useState(0);
  const key = `${target}:${code}:${sort}:${reload}`;
  const [page, setPage] = useState<Page | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [sending, setSending] = useState(false);
  const [askError, setAskError] = useState<string>();
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [replySending, setReplySending] = useState(false);
  const [replyError, setReplyError] = useState<string>();
  const [loginFor, setLoginFor] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    LandingService.questions(target, code, { sort, limit: FIRST_PAGE, offset: 0 }).then(
      data =>
        alive &&
        setPage({
          key,
          items: data.items ?? [],
          total: data.total ?? 0,
          comments: data.comments ?? data.total ?? 0,
          exhausted: (data.items ?? []).length < FIRST_PAGE,
        }),
      (error: unknown) =>
        alive &&
        setPage({
          key,
          items: [],
          total: 0,
          comments: 0,
          error: error instanceof Error ? error.message : "No pudimos cargar los comentarios.",
        }),
    );
    return () => {
      alive = false;
    };
  }, [target, code, sort, key]);

  const ready = page?.key === key ? page : null;
  const comments = ready && !ready.error ? ready.comments : initialComments;
  const items = ready?.items ?? [];

  const update = (fn: (p: Page) => Page) => setPage(p => (p && p.key === key ? fn(p) : p));

  const loadMore = async () => {
    if (!ready || loadingMore) return;
    setLoadingMore(true);
    try {
      const data = await LandingService.questions(target, code, { sort, limit: MORE_PAGE, offset: ready.items.length });
      update(p => {
        const seen = new Set(p.items.map(i => i.id));
        return {
          ...p,
          exhausted: (data.items ?? []).length < MORE_PAGE,
          items: [...p.items, ...(data.items ?? []).filter(i => !seen.has(i.id))],
          total: data.total ?? p.total,
          comments: data.comments ?? p.comments,
        };
      });
    } catch {
      /* el botón sigue ahí para reintentar */
    } finally {
      setLoadingMore(false);
    }
  };

  const ask = async (body: string): Promise<boolean> => {
    setSending(true);
    setAskError(undefined);
    try {
      const res = await LandingService.ask({ target, code, body });
      // El API puede traer la respuesta del bot en item.replies y además en answer: sin repetir.
      const item: QuestionItem = { ...res.item, replies: uniqueById([...(res.item.replies ?? []), ...(res.answer ? [res.answer] : [])]) };
      const published = (res.item.status === "published" ? 1 : 0) + (res.answer?.status === "published" ? 1 : 0);
      update(p => ({
        ...p,
        items: [item, ...p.items.filter(i => i.id !== item.id)],
        total: p.total + (res.item.status === "published" ? 1 : 0),
        comments: p.comments + published,
      }));
      return true;
    } catch (error) {
      setAskError(errorMessage(error));
      return false;
    } finally {
      setSending(false);
    }
  };

  const reply = async (parentId: number, body: string): Promise<boolean> => {
    setReplySending(true);
    setReplyError(undefined);
    try {
      const res = await LandingService.ask({ target, code, body, parent_id: parentId });
      const added = [res.item, ...(res.answer ? [res.answer] : [])];
      update(p => ({
        ...p,
        items: mapItem(p.items, parentId, t => ({ ...t, replies: [...(t.replies ?? []), ...added] })),
        comments: p.comments + added.filter(a => a.status === "published").length,
      }));
      setReplyTo(null);
      return true;
    } catch (error) {
      setReplyError(errorMessage(error));
      return false;
    } finally {
      setReplySending(false);
    }
  };

  const vote = async (item: QuestionItem) => {
    if (!isAuthenticated) {
      setLoginFor(item.id);
      return;
    }
    try {
      const res = await LandingService.helpful(item.id);
      update(p => ({
        ...p,
        items: mapItem(p.items, item.id, i => ({ ...i, voted_by_me: res.voted, helpful_count: res.helpful_count })),
      }));
    } catch (error) {
      if (error instanceof LandingApiError && error.status === 401) setLoginFor(item.id);
    }
  };

  const startReply = (item: QuestionItem) => {
    if (!isAuthenticated) {
      setLoginFor(item.id);
      return;
    }
    setReplyError(undefined);
    setReplyTo(replyTo === item.id ? null : item.id);
  };

  const renderItem = (item: QuestionItem, isReply: boolean) => (
    <div className="flex gap-3">
      <Avatar item={item} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="flex items-center gap-1 text-[15px] font-semibold text-text-primary">
            {item.official ? "Melollevo" : item.author_name}
            {item.official && <VerifiedIcon />}
          </span>
          {item.bot && (
            <span
              title="Generada con IA a partir de la ficha del vehículo"
              className="rounded-full bg-surface-light-2 px-2 py-0.5 text-[11px] font-semibold text-text-secondary"
            >
              Respuesta automática
              <span className="sr-only">: generada con IA a partir de la ficha del vehículo</span>
            </span>
          )}
          <span className="text-caption text-text-tertiary">{relativeTime(item.created_at)}</span>
          {item.status === "pending" && (
            <span className="rounded-full bg-[#fff3cd] px-2 py-0.5 text-[11px] font-semibold text-[#7a5b00]">En revisión</span>
          )}
        </p>
        <p className="mt-1 text-[15px] leading-6 break-words whitespace-pre-line text-text-secondary">{item.body}</p>
        {item.status === "published" && (
          <div className="mt-2 flex items-center gap-4 text-[13px] font-medium text-text-tertiary">
            <button
              type="button"
              onClick={() => void vote(item)}
              aria-pressed={item.voted_by_me}
              className={`inline-flex items-center gap-1.5 transition-colors hover:text-text-primary ${item.voted_by_me ? "text-action-primary" : ""}`}
            >
              <LineIcon name="thumbUp" size={16} fill={item.voted_by_me ? "currentColor" : "none"} />
              Útil ({formatCount(item.helpful_count)})
            </button>
            {!isReply && (
              <button type="button" onClick={() => startReply(item)} className="transition-colors hover:text-text-primary">
                Responder
              </button>
            )}
          </div>
        )}
        {loginFor === item.id && !isAuthenticated && (
          <div className="mt-3">
            <LoginPrompt compact text="Inicia sesión para votar o responder." />
          </div>
        )}
      </div>
    </div>
  );

  const hiddenThreads = ready && !ready.error && !ready.exhausted ? Math.max(0, ready.total - items.length) : 0;

  return (
    <SectionCard
      id="questions"
      icon="chat"
      title={`Preguntas y comentarios (${formatCount(comments)})`}
      aside={
        <label className="flex items-center gap-2 text-[13px] text-text-tertiary">
          <span className="sr-only">Ordenar comentarios</span>
          <select
            value={sort}
            onChange={e => setSort(e.target.value as QuestionSort)}
            className="rounded-lg border border-border-light bg-surface-light px-3 py-2 text-[13px] font-medium text-text-primary focus:border-text-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-text-primary/40"
          >
            <option value="recent">Más recientes</option>
            <option value="helpful">Más útiles</option>
          </select>
        </label>
      }
    >
      <div className="flex flex-col gap-5">
        {sessionLoading ? null : isAuthenticated ? (
          <Composer
            placeholder={`Escribe tu pregunta o comentario sobre este ${target === "lot" ? "lote" : "vehículo"}…`}
            submitLabel="Publicar"
            sending={sending}
            error={askError}
            onSubmit={ask}
          />
        ) : (
          <LoginPrompt text="Inicia sesión para preguntar o comentar." />
        )}

        {sending && <TypingIndicator />}

        {!ready ? (
          <div className="flex animate-pulse flex-col gap-4" aria-hidden>
            {[0, 1, 2].map(i => (
              <div key={i} className="flex gap-3">
                <div className="size-9 rounded-full bg-surface-light-2" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-40 rounded bg-surface-light-2" />
                  <div className="h-3.5 w-full rounded bg-surface-light-2" />
                </div>
              </div>
            ))}
          </div>
        ) : ready.error ? (
          <div className="flex flex-wrap items-center gap-3 text-sm text-text-secondary">
            {ready.error}
            <Button variant="tertiary" onClick={() => setReload(r => r + 1)} className="!px-4 !py-2">
              Reintentar
            </Button>
          </div>
        ) : items.length === 0 ? (
          <p className="text-sm text-text-tertiary">Aún no hay preguntas. ¡Sé el primero en preguntar!</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border-light">
            {items.map(thread => (
              <li key={thread.id} className="flex flex-col gap-4 py-5 first:pt-0">
                {renderItem(thread, false)}
                {(thread.replies?.length ?? 0) > 0 && (
                  <ul className="ml-[18px] flex flex-col gap-4 border-l-2 border-border-light pl-4 md:ml-[18px] md:pl-7">
                    {thread.replies!.map(r => (
                      <li key={r.id}>{renderItem(r, true)}</li>
                    ))}
                  </ul>
                )}
                {replyTo === thread.id && isAuthenticated && (
                  <div className="ml-[18px] border-l-2 border-border-light pl-4 md:pl-7">
                    <Composer
                      placeholder={`Responder a ${thread.author_name}…`}
                      submitLabel="Responder"
                      sending={replySending}
                      error={replyError}
                      onSubmit={body => reply(thread.id, body)}
                      onCancel={() => setReplyTo(null)}
                      autoFocus
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-col gap-3 border-t border-border-light pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-caption text-text-tertiary">
            Los comentarios son públicos y moderados. No compartas datos personales.
          </p>
          {hiddenThreads > 0 && (
            <Button variant="secondary" onClick={() => void loadMore()} disabled={loadingMore} className="!px-4 !py-2">
              {loadingMore
                ? "Cargando…"
                : items.length <= FIRST_PAGE
                  ? `Ver los ${formatCount(comments)} ${plural(comments, "comentario", "comentarios")}`
                  : "Ver más comentarios"}
            </Button>
          )}
        </div>
      </div>
    </SectionCard>
  );
};

/** 401 → sesión vencida; 422 (validation / rejected por moderación) y 429 traen su mensaje. */
const errorMessage = (error: unknown) => {
  if (error instanceof LandingApiError) {
    if (error.status === 401) return "Tu sesión expiró. Ingresa de nuevo para publicar.";
    return error.message;
  }
  return "No pudimos publicar tu comentario. Intenta de nuevo.";
};

const uniqueById = (items: QuestionItem[]) => items.filter((it, i) => items.findIndex(o => o.id === it.id) === i);
