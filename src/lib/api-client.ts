import type { ApiError, ApiSuccess } from "../types/api";

const TOKEN_KEY = "auth_access_token";
const LEGACY_REFRESH_KEY = "auth_refresh_token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

/**
 * Refresh token is managed exclusively via an httpOnly cookie set by the server.
 * Kept as a null-returning helper only to avoid breaking legacy imports during transitions.
 */
export function getStoredRefreshToken(): string | null {
  return null;
}

export function setStoredTokens(accessToken: string, _refreshToken?: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, accessToken);
  localStorage.removeItem(LEGACY_REFRESH_KEY);
}

export function clearStoredTokens(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(LEGACY_REFRESH_KEY);
}

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly code: string = "REQUEST_ERROR",
    readonly status: number = 400,
    readonly details: unknown[] = [],
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

export type RequestOptions = RequestInit & {
  token?: string | null;
  skipAuth?: boolean;
};

let refreshPromise: Promise<string | null> | null = null;

/**
 * Exchange the httpOnly refresh cookie for a fresh access token (and rotated cookie).
 * Deduplicates concurrent callers into a single /api/auth/refresh request.
 */
export async function refreshStoredTokens(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const response = await fetch("/api/auth/refresh", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const body = (await response.json().catch(() => null)) as
        | ApiSuccess<{ tokens: { accessToken: string } }>
        | ApiError
        | null;

      if (!response.ok || !body || !body.success || !body.data?.tokens?.accessToken) {
        if (response.status === 400 || response.status === 401 || response.status === 403) {
          clearStoredTokens();
        }
        return null;
      }

      setStoredTokens(body.data.tokens.accessToken);
      return body.data.tokens.accessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  return requestWithRetry<T>(endpoint, options, false);
}

async function requestWithRetry<T>(
  endpoint: string,
  options: RequestOptions,
  hasRetried: boolean,
): Promise<T> {
  const { token, skipAuth = false, headers, ...rest } = options;
  const authToken = token !== undefined ? token : getStoredToken();

  const reqHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...(headers as Record<string, string>),
  };

  if (!skipAuth && authToken) {
    reqHeaders.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch(endpoint, {
    credentials: "include",
    headers: reqHeaders,
    ...rest,
  });

  if (
    response.status === 401 &&
    !hasRetried &&
    !skipAuth &&
    token === undefined &&
    endpoint !== "/api/auth/refresh"
  ) {
    const latestToken = getStoredToken();
    if (latestToken && latestToken !== authToken) {
      return requestWithRetry<T>(endpoint, options, true);
    }

    const refreshedToken = await refreshStoredTokens();
    if (refreshedToken) {
      return requestWithRetry<T>(endpoint, options, true);
    }
  }

  const body = (await response.json().catch(() => null)) as
    | ApiSuccess<T>
    | ApiError
    | null;

  if (!response.ok || !body || !body.success) {
    const errorBody = body && !body.success ? body.error : null;
    throw new ApiRequestError(
      errorBody?.message ?? `Request failed with status ${response.status}`,
      errorBody?.code ?? "API_ERROR",
      response.status,
      errorBody?.details ?? [],
    );
  }

  return body.data;
}
