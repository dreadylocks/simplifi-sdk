/**
 * API client — thin fetch wrapper for the server-side SDK middleware.
 *
 * All SDK operations run server-side in the Vite dev server middleware
 * (see `server/api-plugin.ts`). The frontend communicates via these
 * simple fetch helpers.
 */
import type { UserProfile, MfaChallenge } from 'simplifi-sdk';

// ---------------------------------------------------------------------------
// Response types
// ---------------------------------------------------------------------------

export type LoginResult =
  | { status: 'authenticated'; profile: UserProfile }
  | { status: 'mfa-required'; mfaInfo: MfaChallenge };

export interface MfaResult {
  status: 'authenticated';
  profile: UserProfile;
}

export type AuthStatus =
  | { authenticated: true; profile: UserProfile }
  | { authenticated: false };

// ---------------------------------------------------------------------------
// Error
// ---------------------------------------------------------------------------

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

const JSON_HEADERS = { 'Content-Type': 'application/json' };

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = await res.json();
  if (!res.ok) {
    throw new ApiError(
      (body as { error?: string }).error ?? `Request failed: ${res.status}`,
      res.status,
    );
  }
  return body as T;
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export function apiLogin(
  email: string,
  password: string,
): Promise<LoginResult> {
  return request<LoginResult>('/api/auth/login', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({ email, password }),
  });
}

export function apiSubmitMfa(code: string): Promise<MfaResult> {
  return request<MfaResult>('/api/auth/mfa', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({ code }),
  });
}

export function apiLogout(): Promise<void> {
  return request('/api/auth/logout', { method: 'POST' });
}

export function apiGetAuthStatus(): Promise<AuthStatus> {
  return request<AuthStatus>('/api/auth/status');
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export function apiGet<T>(path: string): Promise<T> {
  return request<T>(path);
}
