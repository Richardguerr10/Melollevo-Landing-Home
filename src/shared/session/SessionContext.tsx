import { createContext, type ReactNode, useContext, useEffect, useState } from "react";

import { AuthService } from "@/shared/api/auth.service";
import type { CurrentUser } from "@/shared/api/types/api";

interface SessionValue {
  user: CurrentUser | null;
  loading: boolean;
  isAuthenticated: boolean;
}

const SessionContext = createContext<SessionValue>({ user: null, loading: true, isAuthenticated: false });

/** Sesión compartida con el front principal (cookies del mismo backend). */
export const SessionProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    AuthService.getCurrentUser()
      .then(u => alive && setUser(u))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <SessionContext.Provider value={{ user, loading, isAuthenticated: !!user }}>{children}</SessionContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useSession = () => useContext(SessionContext);
