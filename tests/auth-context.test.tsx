import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  AppAuthProvider,
  type AppSession,
  type AuthService,
  useAppAuth,
} from "@/contexts/AuthContext";

const user = {
  id: "user-1",
  name: "Editor",
  email: "editor@example.test",
  image: null,
  role: "EDITOR" as const,
  email_verified: "2026-01-01T00:00:00.000Z",
  session_version: 2,
};

function wrapper(service: AuthService) {
  return function AuthWrapper({ children }: { children: ReactNode }) {
    return (
      <AppAuthProvider service={service}>{children}</AppAuthProvider>
    );
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

describe("auth context", () => {
  it("loads an authenticated session", async () => {
    const service: AuthService = {
      session: vi.fn().mockResolvedValue({ user }),
      login: vi.fn(),
      logout: vi.fn(),
      googleRedirect: vi.fn(),
    };
    const { result } = renderHook(() => useAppAuth(), {
      wrapper: wrapper(service),
    });

    expect(result.current.status).toBe("loading");
    await waitFor(() => expect(result.current.status).toBe("authenticated"));
    expect(result.current.data?.user).toEqual(user);
  });

  it("treats a missing session as unauthenticated", async () => {
    const service: AuthService = {
      session: vi.fn().mockResolvedValue(null),
      login: vi.fn(),
      logout: vi.fn(),
      googleRedirect: vi.fn(),
    };
    const { result } = renderHook(() => useAppAuth(), {
      wrapper: wrapper(service),
    });

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));
    expect(result.current.data).toBeNull();
  });

  it("updates state after login and logout", async () => {
    const service: AuthService = {
      session: vi.fn().mockResolvedValue(null),
      login: vi.fn().mockResolvedValue({ user }),
      logout: vi.fn().mockResolvedValue(undefined),
      googleRedirect: vi.fn(),
    };
    const { result } = renderHook(() => useAppAuth(), {
      wrapper: wrapper(service),
    });
    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));

    await act(() => result.current.login("editor@example.test", "Password1!"));
    expect(result.current.status).toBe("authenticated");
    expect(result.current.data?.user.role).toBe("EDITOR");

    await act(() => result.current.logout());
    expect(result.current.status).toBe("unauthenticated");
    expect(result.current.data).toBeNull();
  });

  it("does not let a pending mount refresh overwrite a later login", async () => {
    const pendingSession = deferred<AppSession | null>();
    const service: AuthService = {
      session: vi.fn(() => pendingSession.promise),
      login: vi.fn().mockResolvedValue({ user }),
      logout: vi.fn().mockResolvedValue(undefined),
      googleRedirect: vi.fn(),
    };
    const { result } = renderHook(() => useAppAuth(), {
      wrapper: wrapper(service),
    });

    await act(async () => {
      await result.current.login("editor@example.test", "Password1!");
    });
    pendingSession.resolve(null);

    await waitFor(() => expect(result.current.status).toBe("authenticated"));
    expect(result.current.data?.user).toEqual(user);
  });

  it("does not let a later refresh overwrite a completed login", async () => {
    const pendingLogin = deferred<AppSession>();
    const pendingRefresh = deferred<AppSession | null>();
    const service: AuthService = {
      session: vi.fn()
        .mockResolvedValueOnce(null)
        .mockImplementationOnce(() => pendingRefresh.promise),
      login: vi.fn(() => pendingLogin.promise),
      logout: vi.fn().mockResolvedValue(undefined),
      googleRedirect: vi.fn(),
    };
    const { result } = renderHook(() => useAppAuth(), {
      wrapper: wrapper(service),
    });
    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));

    let loginPromise!: Promise<AppSession>;
    await act(async () => {
      loginPromise = result.current.login("editor@example.test", "Password1!");
    });
    const refreshPromise = result.current.refresh();
    await act(async () => {
      pendingLogin.resolve({ user });
      await loginPromise;
    });
    await act(async () => {
      pendingRefresh.resolve(null);
      await refreshPromise;
    });

    expect(result.current.status).toBe("authenticated");
    expect(result.current.data?.user).toEqual(user);
  });

  it("restores unauthenticated state when login fails during the mount refresh", async () => {
    const pendingSession = deferred<AppSession | null>();
    const service: AuthService = {
      session: vi.fn()
        .mockImplementationOnce(() => pendingSession.promise)
        .mockResolvedValueOnce(null),
      login: vi.fn().mockRejectedValue(new Error("Invalid credentials")),
      logout: vi.fn().mockResolvedValue(undefined),
      googleRedirect: vi.fn(),
    };
    const { result } = renderHook(() => useAppAuth(), {
      wrapper: wrapper(service),
    });

    await act(async () => {
      await expect(result.current.login("reader@example.test", "wrong")).rejects.toThrow("Invalid credentials");
    });
    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));
    pendingSession.resolve({ user });
    await waitFor(() => expect(result.current.data).toBeNull());
  });

  it("does not let a pending mount refresh resurrect a logged-out user", async () => {
    const pendingSession = deferred<AppSession | null>();
    const service: AuthService = {
      session: vi.fn(() => pendingSession.promise),
      login: vi.fn().mockResolvedValue({ user }),
      logout: vi.fn().mockResolvedValue(undefined),
      googleRedirect: vi.fn(),
    };
    const { result } = renderHook(() => useAppAuth(), {
      wrapper: wrapper(service),
    });

    await act(async () => {
      await result.current.login("editor@example.test", "Password1!");
      await result.current.logout();
    });
    pendingSession.resolve({ user });

    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));
    expect(result.current.data).toBeNull();
  });

  it("delegates Google login without changing the current UI state", async () => {
    const googleRedirect = vi.fn();
    const service: AuthService = {
      session: vi.fn().mockResolvedValue(null),
      login: vi.fn(),
      logout: vi.fn(),
      googleRedirect,
    };
    const { result } = renderHook(() => useAppAuth(), {
      wrapper: wrapper(service),
    });
    await waitFor(() => expect(result.current.status).toBe("unauthenticated"));

    act(() => result.current.googleRedirect("/profile"));
    expect(googleRedirect).toHaveBeenCalledWith("/profile");
  });
});
