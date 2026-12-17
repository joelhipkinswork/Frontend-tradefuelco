// Copied from the backend's packages/shared-types (tradefuel monorepo) so this app builds on its own.
// Keep in sync when the API's types change.

// Plain types shared by the services and, later, the Next.js dashboard and
// mobile app. Keep this package free of runtime dependencies.

export const USER_ROLES = ["ADMIN", "STAFF", "CLIENT"] as const;
/** ADMIN/STAFF = Trade Fuel team; CLIENT = a contractor using the dashboard/app. */
export type UserRole = (typeof USER_ROLES)[number];

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  role: UserRole;
  emailVerified: boolean;
  isActive: boolean;
  /** False for Google-only accounts until they set a password. */
  hasPassword: boolean;
  googleLinked: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AuthTokens {
  /** Short-lived JWT, sent as `Authorization: Bearer <token>`. */
  accessToken: string;
  /** Seconds until the access token expires. */
  accessTokenExpiresIn: number;
  /** Opaque, single-use; exchange at POST /auth/refresh for a new pair. */
  refreshToken: string;
  refreshTokenExpiresAt: string;
}

export interface AuthResponse {
  user: AuthUser;
  tokens: AuthTokens;
}

/** Claims inside the access token. */
export interface AccessTokenPayload {
  typ: "access";
  sub: string;
  email: string;
  role: UserRole;
}

/** What JwtAuthGuard attaches to `request.user`. */
export interface RequestUser {
  id: string;
  email: string;
  role: UserRole;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
