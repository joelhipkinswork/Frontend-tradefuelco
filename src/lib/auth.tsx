"use client";

import type { AuthResponse, AuthUser } from "@/lib/types";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authApi, refresh, tokenStore, usersApi } from "./api";
import { clear } from "./store";

/** sessionStorage key: where to go after signing in, e.g. back to an invite. */
export const AFTER_SIGN_IN = "tf.next";

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  signIn: (res: AuthResponse) => void;
  signOut: () => Promise<void>;
  setUser: (u: AuthUser) => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    tokenStore.onSignedOut(() => {
      clear();
      setUser(null);
      router.replace("/login");
    });
    (async () => {
      if (await refresh()) {
        try {
          setUser(await usersApi.me());
        } catch {}
      }
      setLoading(false);
    })();
  }, [router]);

  const signIn = useCallback((res: AuthResponse) => {
    tokenStore.set(res.tokens);
    setUser(res.user);
  }, []);

  const signOut = useCallback(async () => {
    const rt = tokenStore.refreshToken();
    tokenStore.clear();
    setUser(null);
    clear();
    if (rt) await authApi.logout(rt).catch(() => {});
    router.replace("/login");
  }, [router]);

  const value = useMemo(() => ({ user, loading, signIn, signOut, setUser }), [user, loading, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth outside AuthProvider");
  return ctx;
}

export const isTeam = (u: AuthUser | null) => u?.role === "ADMIN" || u?.role === "STAFF";

/** Whether anyone can create an account (null while loading). The server enforces it; this only shapes the screens. */
export function useSignupOpen() {
  const [open, setOpen] = useState<boolean | null>(null);
  useEffect(() => {
    authApi.options().then((o) => setOpen(o.signup), () => setOpen(true));
  }, []);
  return open;
}
