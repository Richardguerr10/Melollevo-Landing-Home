import type { Centrifuge, Subscription } from "centrifuge";

import { API_URL, CENTRIFUGO_URL, USE_CENTRIFUGO } from "@/config/env";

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

export const realtime = {
  enabled: USE_CENTRIFUGO,

  /** Se suscribe a los canales pedidos y suelta los que ya no están en la lista. */
  sync(channels: string[]) {
    if (!USE_CENTRIFUGO) return;
    const wanted = new Set(channels);
    for (const [channel, sub] of subscriptions) {
      if (!wanted.has(channel)) {
        sub.unsubscribe();
        client?.removeSubscription(sub);
        subscriptions.delete(channel);
      }
    }
    if (wanted.size === 0) return;
    void getClient().then(c => {
      for (const channel of wanted) {
        if (subscriptions.has(channel)) continue;
        const sub = c.getSubscription(channel) ?? c.newSubscription(channel);
        sub.on("publication", ctx => {
          listeners.forEach(l => l(channel, ctx.data as RealtimeMessage));
        });
        sub.subscribe();
        subscriptions.set(channel, sub);
      }
    });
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
    client?.disconnect();
    client = null;
    clientPromise = null;
  },
};
