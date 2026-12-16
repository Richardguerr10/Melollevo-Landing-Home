import { createApi, refreshSession } from "@/shared/lib/http";
import type { CurrentUser } from "@/shared/api/types/api";

const api = createApi("/auth");

export const AuthService = {
  /**
   * Usuario de la sesión (cookie). null si es un visitante. Si el access token
   * venció pero el refresh sigue vivo, renueva y reintenta una vez.
   */
  getCurrentUser(): Promise<CurrentUser | null> {
    // Una sola consulta en curso aunque la pidan varios montajes (StrictMode).
    currentUserRequest ??= loadCurrentUser().finally(() => {
      currentUserRequest = null;
    });
    return currentUserRequest;
  },
};

let currentUserRequest: Promise<CurrentUser | null> | null = null;

const loadCurrentUser = async (): Promise<CurrentUser | null> => {
  const fetchUser = async () => (await api.get<CurrentUser>("/get-current-user")).data;
  try {
    return await fetchUser();
  } catch {
    if (await refreshSession()) {
      try {
        return await fetchUser();
      } catch {
        return null;
      }
    }
    return null;
  }
};
