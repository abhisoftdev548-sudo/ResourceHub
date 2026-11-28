import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, setAccessToken, setUnauthorizedHandler, refreshSession } from "@/lib/api";
import type { User } from "@/lib/types";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
}

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthResponse {
  success: true;
  data: { user: User; accessToken: string };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isAdmin: false,
    isLoading: true,
  });

  const applyUser = useCallback((user: User | null) => {
    setState({
      user,
      isAuthenticated: user !== null,
      isAdmin: user?.role === "admin",
      isLoading: false,
    });
  }, []);

  // Restore session on mount (refresh cookie → access token).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const session = await refreshSession();
      if (cancelled) return;
      if (session) {
        setAccessToken(session.accessToken);
        const me = await api<{ data: { user: User } }>("/auth/me");
        if (!cancelled) applyUser(me.data.user);
      } else {
        setState((s) => ({ ...s, isLoading: false }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applyUser]);

  // Central 401 handling: clear session state.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAccessToken(null);
      applyUser(null);
    });
    return () => setUnauthorizedHandler(null);
  }, [applyUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await api<AuthResponse>("/auth/login", {
        method: "POST",
        body: { email, password },
        skipAuth: true,
      });
      setAccessToken(res.data.accessToken);
      applyUser(res.data.user);
      return res.data.user;
    },
    [applyUser],
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const res = await api<AuthResponse>("/auth/register", {
        method: "POST",
        body: { name, email, password },
        skipAuth: true,
      });
      setAccessToken(res.data.accessToken);
      applyUser(res.data.user);
      return res.data.user;
    },
    [applyUser],
  );

  const logout = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } finally {
      setAccessToken(null);
      applyUser(null);
    }
  }, [applyUser]);

  const refreshUser = useCallback(async () => {
    const me = await api<{ data: { user: User } }>("/auth/me");
    applyUser(me.data.user);
  }, [applyUser]);

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, login, register, logout, refreshUser }),
    [state, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
