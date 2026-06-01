import axios from 'axios';
import type { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import {
  authorize,
  exchangeCode,
  refreshAccessToken,
  BASE_URL,
} from './auth.js';
import { SimplifiTokenError } from './errors.js';
import { unpaginate } from './paginator.js';
import { InMemoryTokenStore } from './token-store.js';
import type {
  Dataset,
  MfaChallenge,
  SimplifiClientOptions,
  StoredTokens,
  TokenStore,
  UserProfile,
} from './types.js';
import { Workspace } from './workspace.js';

/** Buffer (in ms) subtracted from token expiry to avoid edge-case races. */
const EXPIRY_BUFFER_MS = 60_000;

/**
 * Unofficial Node SDK client for Quicken Simplifi.
 *
 * @example
 * ```ts
 * const client = new SimplifiClient();
 * await client.login('user@example.com', 'password');
 *
 * const ws = await client.workspace();
 * const transactions = await ws.transactions();
 * ```
 */
export class SimplifiClient {
  private readonly _tokenStore: TokenStore;
  private readonly _http: AxiosInstance;
  private readonly _onMfaRequired?: (info: MfaChallenge) => Promise<string>;

  /** In-memory cache of the current tokens (mirrors what's in the store). */
  private _tokens: StoredTokens | null = null;

  constructor(options?: SimplifiClientOptions) {
    this._tokenStore = options?.tokenStore ?? new InMemoryTokenStore();
    this._onMfaRequired = options?.onMfaRequired;
    this._http = axios.create({
      baseURL: options?.baseUrl ?? BASE_URL,
    });
  }

  /**
   * Authenticate with email + password.
   *
   * Handles MFA if an `onMfaRequired` callback was provided in the
   * constructor options. Stores both access and refresh tokens via the
   * configured {@link TokenStore}.
   *
   * @param email    - Quicken Simplifi account email.
   * @param password - Quicken Simplifi account password.
   */
  async login(email: string, password: string): Promise<void> {
    const code = await authorize(
      this._http,
      email,
      password,
      this._onMfaRequired,
    );
    const tokenResponse = await exchangeCode(this._http, code);

    const tokens: StoredTokens = {
      accessToken: tokenResponse.accessToken,
      refreshToken: tokenResponse.refreshToken,
      expiresAt: this._resolveExpiry(tokenResponse),
    };

    await this._tokenStore.set(tokens);
    this._tokens = tokens;
  }

  /**
   * Set a pre-existing access token directly.
   *
   * No refresh token is available — when this token expires the consumer
   * must re-authenticate via {@link login}.
   *
   * @param accessToken - A valid Quicken Simplifi access token.
   */
  async loginWithToken(accessToken: string): Promise<void> {
    const tokens: StoredTokens = { accessToken };
    await this._tokenStore.set(tokens);
    this._tokens = tokens;
  }

  /**
   * Get a {@link Workspace} for the given dataset ID, or the first
   * available workspace if no ID is provided.
   *
   * @param id - Optional dataset ID. If omitted, the first workspace is used.
   * @returns A {@link Workspace} scoped to the dataset.
   */
  async workspace(id?: string): Promise<Workspace> {
    const datasetId = id ?? (await this._firstWorkspaceId());
    return new Workspace(datasetId, (config) => this._authenticatedRequest(config));
  }

  /**
   * List all workspaces (datasets) available to the authenticated user.
   *
   * @returns An array of {@link Dataset} objects.
   */
  async getWorkspaces(): Promise<Dataset[]> {
    return unpaginate<Dataset>(
      (config) => this._authenticatedRequest(config),
      '/datasets',
      undefined,
      { limit: '1000' },
    );
  }

  /**
   * Fetch the authenticated user's profile.
   *
   * @returns The {@link UserProfile} for the current user.
   */
  async getProfile(): Promise<UserProfile> {
    const response = await this._authenticatedRequest<UserProfile>({
      method: 'GET',
      url: '/userprofiles/me',
    });
    return response.data;
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  /**
   * Perform an HTTP request with automatic token management.
   *
   * - Ensures tokens are loaded from the store.
   * - Refreshes expired tokens (if a refresh token is available).
   * - Attaches the `Authorization: Bearer` header.
   * - On 401, attempts one refresh before failing.
   */
  private async _authenticatedRequest<T = unknown>(
    config: AxiosRequestConfig,
  ): Promise<AxiosResponse<T>> {
    await this._ensureValidToken();

    try {
      return await this._http.request<T>({
        ...config,
        headers: {
          ...config.headers,
          Authorization: `Bearer ${this._tokens?.accessToken}`,
        },
      });
    } catch (error: unknown) {
      // On 401, attempt one refresh before giving up.
      if (
        axios.isAxiosError(error) &&
        error.response?.status === 401 &&
        this._tokens?.refreshToken
      ) {
        await this._refreshToken();
        return this._http.request<T>({
          ...config,
          headers: {
            ...config.headers,
            Authorization: `Bearer ${this._tokens?.accessToken}`,
          },
        });
      }
      throw error;
    }
  }

  /** Ensure we have a non-expired access token, refreshing if needed. */
  private async _ensureValidToken(): Promise<void> {
    if (!this._tokens) {
      this._tokens = await this._tokenStore.get();
    }
    if (!this._tokens) {
      throw new SimplifiTokenError(
        'No tokens available. Call login() or loginWithToken() first.',
      );
    }
    if (this._isExpired(this._tokens)) {
      if (!this._tokens.refreshToken) {
        throw new SimplifiTokenError(
          'Access token has expired and no refresh token is available. Re-authenticate with login().',
        );
      }
      await this._refreshToken();
    }
  }

  /** Exchange the current refresh token for a new token pair. */
  private async _refreshToken(): Promise<void> {
    const refreshToken = this._tokens?.refreshToken;
    if (!refreshToken) {
      throw new SimplifiTokenError('No refresh token available.');
    }

    const tokenResponse = await refreshAccessToken(this._http, refreshToken);

    const tokens: StoredTokens = {
      accessToken: tokenResponse.accessToken,
      // Keep the old refresh token if the server didn't issue a new one.
      refreshToken: tokenResponse.refreshToken ?? refreshToken,
      expiresAt: this._resolveExpiry(tokenResponse),
    };

    await this._tokenStore.set(tokens);
    this._tokens = tokens;
  }

  /** Check whether the given tokens have expired (with a 60 s buffer). */
  private _isExpired(tokens: StoredTokens): boolean {
    if (!tokens.expiresAt) return false;
    const expiresAt = new Date(tokens.expiresAt).getTime();
    return Date.now() >= expiresAt - EXPIRY_BUFFER_MS;
  }

  /**
   * Determine the expiry timestamp from a token response.
   * Prefers the explicit `accessTokenExpired` ISO string, falls back
   * to computing from `expires_in`.
   */
  private _resolveExpiry(
    response: { accessTokenExpired?: string; expires_in?: number },
  ): string | undefined {
    if (response.accessTokenExpired) {
      return response.accessTokenExpired;
    }
    if (response.expires_in) {
      return new Date(Date.now() + response.expires_in * 1000).toISOString();
    }
    return undefined;
  }

  /** Fetch the first available workspace ID. */
  private async _firstWorkspaceId(): Promise<string> {
    const workspaces = await this.getWorkspaces();
    if (workspaces.length === 0) {
      throw new SimplifiTokenError('No workspaces found for this account.');
    }
    return workspaces[0].id;
  }
}
