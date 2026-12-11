import { useSyncExternalStore } from "react";

/**
 * Reloj compartido: un solo setInterval para todos los contadores de la página
 * (tarjetas, franja del evento, eventos) en vez de uno por componente.
 */
let now = Date.now();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  if (!timer) {
    timer = setInterval(() => {
      now = Date.now();
      listeners.forEach(l => l());
    }, 1000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
};

export const useNow = () => useSyncExternalStore(subscribe, () => now);
