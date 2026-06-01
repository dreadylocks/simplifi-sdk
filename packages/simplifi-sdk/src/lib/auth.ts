import type { AxiosInstance } from 'axios';
import { randomUUID } from 'node:crypto';
import { SimplifiAuthError, SimplifiMfaError } from './errors.js';
import type {
  AuthorizeResponse,
  MfaChallenge,
  TokenResponse,
} from './types.js';

export const CLIENT_ID = 'acme_web';
export const CLIENT_SECRET = 'BCDCxXwdWYcj@bK6';
export const REDIRECT_URI = 'https://app.simplifimoney.com/login';
export const BASE_URL = 'https://services.quicken.com';

/**
 * Perform the two-step OAuth-like authorization flow.
 *
 * 1. POST credentials to `/oauth/authorize`.
 * 2. If the backend responds with `"MFA code sent"`, invoke the
 *    `onMfaRequired` callback and re-POST with the code.
 *
 * @param http          - An axios instance (base URL should be set).
 * @param email         - Quicken Simplifi account email.
 * @param password      - Quicken Simplifi account password.
 * @param onMfaRequired - Async callback that receives MFA challenge info
 *                        and returns the user-supplied code. If omitted and
 *                        MFA is triggered, a {@link SimplifiMfaError} is thrown.
 * @returns The authorization code to exchange for tokens via {@link exchangeCode}.
 * @throws {SimplifiMfaError} If MFA is required but no callback was provided,
 *                            or the submitted code was rejected.
 * @throws {SimplifiAuthError} On unexpected auth responses (e.g. account locked).
 */
export async function authorize(
  http: AxiosInstance,
  email: string,
  password: string,
  onMfaRequired?: (info: MfaChallenge) => Promise<string>,
): Promise<string> {
  const body = {
    clientId: CLIENT_ID,
    username: email,
    password,
    redirectUri: REDIRECT_URI,
    responseType: 'code',
    mfaChannel: null as string | null,
    mfaCode: null as string | null,
    threatMetrixRequestId: null,
    threatMetrixSessionId: randomUUID(),
  };

  const initial = await http.post<AuthorizeResponse>(
    '/oauth/authorize',
    body,
  );
  let data = initial.data;

  if (data.status === 'MFA code sent') {
    if (!onMfaRequired) {
      throw new SimplifiMfaError(
        'MFA is required but no onMfaRequired callback was provided.',
      );
    }

    const channel = data.mfaChannel ?? 'SMS';
    const mfaCode = await onMfaRequired({
      channel,
      phone: data.phone,
      email: data.email,
      mfaId: data.mfaId,
    });

    body.mfaChannel = channel;
    body.mfaCode = mfaCode;
    body.threatMetrixSessionId = randomUUID();

    const mfaResponse = await http.post<AuthorizeResponse>(
      '/oauth/authorize',
      body,
    );
    data = mfaResponse.data;

    if (data.status !== 'User passed MFA') {
      throw new SimplifiAuthError(
        `MFA verification failed: ${data.status}`,
      );
    }
  }

  if (!data.code) {
    throw new SimplifiAuthError(
      `Unexpected authorize response status: ${data.status}`,
    );
  }

  return data.code;
}

/**
 * Exchange an authorization code for an access + refresh token pair.
 *
 * @param http - An axios instance (base URL should be set).
 * @param code - The authorization code from {@link authorize}.
 * @returns The full token response including `accessToken`, `refreshToken`,
 *          and expiry information.
 */
export async function exchangeCode(
  http: AxiosInstance,
  code: string,
): Promise<TokenResponse> {
  const response = await http.post<TokenResponse>('/oauth/token', {
    clientId: CLIENT_ID,
    clientSecret: CLIENT_SECRET,
    grantType: 'authorization_code',
    code,
    redirectUri: REDIRECT_URI,
  });

  return response.data;
}

/**
 * Use a refresh token to obtain a new access + refresh token pair.
 *
 * If the response omits `refreshToken`, the caller should keep the
 * existing one.
 *
 * @param http         - An axios instance (base URL should be set).
 * @param refreshToken - The refresh token from a previous token exchange.
 * @returns A fresh token response.
 */
export async function refreshAccessToken(
  http: AxiosInstance,
  refreshToken: string,
): Promise<TokenResponse> {
  const response = await http.post<TokenResponse>('/oauth/token', {
    clientId: CLIENT_ID,
    clientSecret: CLIENT_SECRET,
    grantType: 'refresh_token',
    refreshToken,
    redirectUri: REDIRECT_URI,
  });

  return response.data;
}
