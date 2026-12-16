import type { Centrifuge, Subscription } from "centrifuge";

import { API_URL, CENTRIFUGO_URL, USE_CENTRIFUGO } from "@/shared/config/env";

/**
 * Tiempo real de los eventos, con el mismo Centrifugo y los mismos canales que
 * websocketGlobalsingleton.ts del front principal (auction:{id},
 * batch_auction:{id}). El token sale de /ws/centrifugo-token, que exige sesión:
 * igual que en el front, los visitantes sin sesión no se conectan.
 */
export interface RealtimeMessage {
  type: string;
  auction_id?: number;
  batch_auction_id?: number;
  new_end_time?: string;
  [key: string]: unknown;
}

type Listener = (channel: string, message: RealtimeMessage) => void;

let client: Centrifuge | null = null;
let clientPromise: Promise<Centrifuge> | null = null;
const listeners = new Set<Listener>();
const subscriptions = new Map<string, Subscription>();

// El SDK (con protobuf) pesa ~400 kB: se descarga solo si hay sesión.
const getClient = (): Promise<Centrifuge> => {
  clientPromise ??= import("centrifuge").then(({ Centrifuge, UnauthorizedError }) => {
    const c = new Centrifuge(CENTRIFUGO_URL, {
      getToken: async () => {
        const r = await fetch(`${API_URL}/ws/centrifugo-token`, { credentials: "include" });
        // 401/403: sin sesión válida no tiene sentido reintentar (ver el front principal).
        if (r.status === 401 || r.status === 403) throw new UnauthorizedError(`token ${r.status}`);
        if (!r.ok) throw new Error(`token ${r.status}`);
        return ((await r.json()) as { token: string }).token;
      },
    });
    c.connect();
    client = c;
    return c;
  });
  return clientPromise;
};

/**
 * Canales con conteo de referencias: varios componentes de la misma página
 * (eventos activos, panel de puja…) pueden pedir canales a la vez sin soltarse
 * los del otro. Un canal se da de baja solo cuando nadie lo necesita.
 */
const refs = new Map<string, number>();

const subscribe = (c: Centrifuge, channel: string) => {
  if ((refs.get(channel) ?? 0) === 0 || subscriptions.has(channel)) return;
  const sub = c.getSubscription(channel) ?? c.newSubscription(channel);
  sub.on("publication", ctx => {
    listeners.forEach(l => l(channel, ctx.data as RealtimeMessage));
  });
  sub.subscribe();
  subscriptions.set(channel, sub);
};

const unsubscribe = (channel: string) => {
  const sub = subscriptions.get(channel);
  if (!sub) return;
  sub.unsubscribe();
  client?.removeSubscription(sub);
  subscriptions.delete(channel);
};

const retain = (channels: Iterable<string>) => {
  const added: string[] = [];
  for (const channel of channels) {
    refs.set(channel, (refs.get(channel) ?? 0) + 1);
    added.push(channel);
  }
  if (added.length === 0) return;
  // Si se suelta antes de que conecte el cliente, subscribe() ve refs = 0 y no hace nada.
  void getClient().then(c => added.forEach(channel => subscribe(c, channel)));
};

const release = (channels: Iterable<string>) => {
  for (const channel of channels) {
    const n = (refs.get(channel) ?? 0) - 1;
    if (n > 0) {
      refs.set(channel, n);
    } else {
      refs.delete(channel);
      unsubscribe(channel);
    }
  }
};

/** Canales del llamador "por defecto" de sync() (API anterior, p. ej. useActiveEvents). */
let synced = new Set<string>();

export const realtime = {
  enabled: USE_CENTRIFUGO,

  /**
   * Pide los canales y devuelve la función que los suelta (una sola vez).
   * Úsese en efectos: `useEffect(() => realtime.acquire(channels), [channels])`.
   */
  acquire(channels: string[]): () => void {
    if (!USE_CENTRIFUGO) return () => {};
    const mine = [...new Set(channels)];
    retain(mine);
    let released = false;
    return () => {
      if (released) return;
      released = true;
      release(mine);
    };
  },

  /**
   * Compatibilidad: un único conjunto de canales "por defecto" que reemplaza al
   * anterior (sync([]) lo suelta). Comparte el conteo con acquire(), así que no
   * da de baja canales que otro componente siga usando.
   */
  sync(channels: string[]) {
    if (!USE_CENTRIFUGO) return;
    const next = new Set(channels);
    // Primero se retienen los nuevos y luego se sueltan los viejos: los que siguen no se resuscriben.
    retain([...next].filter(c => !synced.has(c)));
    release([...synced].filter(c => !next.has(c)));
    synced = next;
  },

  listen(listener: Listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  disconnect() {
    subscriptions.forEach(sub => sub.unsubscribe());
    subscriptions.clear();
    refs.clear();
    synced = new Set();
    client?.disconnect();
    client = null;
    clientPromise = null;
  },
};
