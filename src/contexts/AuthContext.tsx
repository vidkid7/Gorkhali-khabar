"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ApiError } from "@/lib/api/client";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { AppSession } from "@/lib/auth-types";

export type { AppSession, AppUser, UserRole } from "@/lib/auth-types";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

export interface AuthService {
  session(): Promise<AppSession | null>;
  login(email: string, password: string): Promise<AppSession>;
  logout(): Promise<void>;
  googleRedirect(callbackUrl: string): void;
}

interface AuthContextValue {
  data: AppSession | null;
  status: AuthStatus;
  login(email: string, password: string): Promise<AppSession>;
  logout(): Promise<void>;
  refresh(): Promise<AppSession | null>;
  googleRedirect(callbackUrl: string): void;
}

function safeCallbackUrl(value: string): string {
  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\")
  ) {
    return "/";
  }

  return value;
}

export const authService: AuthService = {
  async session() {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase.auth.getClaims();
    if (error || !data?.claims?.sub) return null;

    const response = await fetch("/api/v1/auth/session", { cache: "no-store" });
    if (!response.ok) return null;
    const payload = await response.json();
    return payload?.success && payload.data ? (payload.data as AppSession) : null;
  },

  async login(email, password) {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      throw new ApiError(
        error.status === 429 ? "Too many login attempts. Try again later." : "Invalid email or password.",
        error.status ?? 401,
      );
    }

    const session = await this.session();
    if (!session) {
      await supabase.auth.signOut();
      throw new ApiError("This account is inactive or is not linked to an app user.", 403);
    }
    return session;
  },

  async logout() {
    const { error } = await getSupabaseBrowserClient().auth.signOut();
    if (error) throw new ApiError("Unable to end the session.", 500);
  },

  googleRedirect(callbackUrl) {
    const callback = new URL("/auth/callback", window.location.origin);
    callback.searchParams.set("next", safeCallbackUrl(callbackUrl));
    void getSupabaseBrowserClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback.toString() },
    });
  },
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
  service = authService,
}: {
  children: ReactNode;
  service?: AuthService;
}) {
  const [data, setData] = useState<AppSession | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const authVersionRef = useRef(0);
  const refreshRequestRef = useRef(0);

  const refresh = useCallback(async () => {
    const authVersion = authVersionRef.current;
    const requestId = ++refreshRequestRef.current;

    const isCurrentRequest = () =>
      authVersionRef.current === authVersion &&
      refreshRequestRef.current === requestId;

    try {
      const session = await service.session();
      if (isCurrentRequest()) {
        setData(session);
        setStatus(session ? "authenticated" : "unauthenticated");
      }
      return session;
    } catch {
      if (isCurrentRequest()) {
        setData(null);
        setStatus("unauthenticated");
      }
      return null;
    }
  }, [service]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(
    async (email: string, password: string) => {
      const authVersion = ++authVersionRef.current;
      refreshRequestRef.current += 1;
      try {
        const session = await service.login(email, password);
        if (authVersionRef.current === authVersion) {
          refreshRequestRef.current += 1;
          setData(session);
          setStatus("authenticated");
        }
        return session;
      } catch (error) {
        if (authVersionRef.current === authVersion) {
          await refresh();
        }
        throw error;
      }
    },
    [refresh, service],
  );

  const logout = useCallback(async () => {
    const authVersion = ++authVersionRef.current;
    refreshRequestRef.current += 1;
    try {
      await service.logout();
    } finally {
      if (authVersionRef.current === authVersion) {
        setData(null);
        setStatus("unauthenticated");
      }
    }
  }, [service]);

  const googleRedirect = useCallback(
    (callbackUrl: string) => service.googleRedirect(callbackUrl),
    [service],
  );

  const value = useMemo<AuthContextValue>(
    () => ({ data, status, login, logout, refresh, googleRedirect }),
    [data, googleRedirect, login, logout, refresh, status],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const AppAuthProvider = AuthProvider;

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}

export const useAppAuth = useAuth;
