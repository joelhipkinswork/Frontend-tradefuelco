import type { AuthResponse, AuthTokens, AuthUser, Paginated, UserRole } from "@/lib/types";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4400";

const REFRESH_KEY = "tf.refresh";

/** Access token lives in memory only; the refresh token in localStorage (same API as mobile). */
let accessToken: string | null = null;
let refreshing: Promise<boolean> | null = null;
let onSignedOut: (() => void) | null = null;

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const tokenStore = {
  set(tokens: AuthTokens) {
    accessToken = tokens.accessToken;
    localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
  },
  clear() {
    accessToken = null;
    localStorage.removeItem(REFRESH_KEY);
  },
  refreshToken: () => (typeof window === "undefined" ? null : localStorage.getItem(REFRESH_KEY)),
  onSignedOut(cb: () => void) {
    onSignedOut = cb;
  },
};

async function raw<T>(path: string, init: RequestInit = {}, auth = true): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (auth && accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (!res.ok) {
    let message = res.statusText;
    try {
      const body = await res.json();
      message = Array.isArray(body.message) ? body.message.join(", ") : (body.message ?? message);
    } catch {}
    throw new ApiError(res.status, message);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

/** Exchanges the stored refresh token for a new pair. Deduped across parallel callers. */
export function refresh(): Promise<boolean> {
  refreshing ??= (async () => {
    const rt = tokenStore.refreshToken();
    if (!rt) return false;
    try {
      const res = await raw<AuthResponse>("/auth/refresh", { method: "POST", body: JSON.stringify({ refreshToken: rt }) }, false);
      tokenStore.set(res.tokens);
      return true;
    } catch {
      tokenStore.clear();
      return false;
    }
  })().finally(() => (refreshing = null));
  return refreshing;
}

/** Authenticated request; retries once after a refresh on 401. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!accessToken) await refresh();
  try {
    return await raw<T>(path, init);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401 && (await refresh())) return raw<T>(path, init);
    if (e instanceof ApiError && e.status === 401) onSignedOut?.();
    throw e;
  }
}

const post = (body: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(body) });

export const authApi = {
  login: (email: string, password: string) => raw<AuthResponse>("/auth/login", post({ email, password }), false),
  register: (email: string, password: string, name?: string) =>
    raw<AuthResponse>("/auth/register", post({ email, password, name }), false),
  google: (idToken: string) => raw<AuthResponse>("/auth/google", post({ idToken }), false),
  forgot: (email: string) => raw<void>("/auth/password/forgot", post({ email }), false),
  reset: (token: string, password: string) => raw<void>("/auth/password/reset", post({ token, password }), false),
  logout: (refreshToken: string) => raw<void>("/auth/logout", post({ refreshToken }), false),
  logoutAll: () => api<void>("/auth/logout-all", { method: "POST" }),
  changePassword: (newPassword: string, currentPassword?: string) =>
    api<void>("/auth/password/change", post({ currentPassword, newPassword })),
};

export const usersApi = {
  me: () => api<AuthUser>("/users/me"),
  updateMe: (data: { name?: string; avatarUrl?: string }) =>
    api<AuthUser>("/users/me", { method: "PATCH", body: JSON.stringify(data) }),
  list: (q: { page?: number; pageSize?: number; search?: string; role?: UserRole }) => {
    const params = new URLSearchParams();
    Object.entries(q).forEach(([k, v]) => v !== undefined && v !== "" && params.set(k, String(v)));
    return api<Paginated<AuthUser>>(`/users?${params}`);
  },
  update: (id: string, data: { name?: string; role?: UserRole; isActive?: boolean }) =>
    api<AuthUser>(`/users/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
};
