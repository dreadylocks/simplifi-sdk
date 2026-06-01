import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { SimplifiClient } from './client.js';
import { SimplifiTokenError } from './errors.js';
import { Workspace } from './workspace.js';
import { BASE_URL } from './auth.js';
import type { TokenStore, StoredTokens } from './types.js';

// ---------------------------------------------------------------------------
// MSW server
// ---------------------------------------------------------------------------
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

/** Handler: successful token exchange. */
function handleTokenExchange() {
  return http.post(`${BASE_URL}/oauth/token`, () =>
    HttpResponse.json({
      accessToken: 'test-access-token',
      refreshToken: 'test-refresh-token',
      expires_in: 3599,
      accessTokenExpired: new Date(Date.now() + 3_600_000).toISOString(),
      refreshTokenExpired: new Date(Date.now() + 86_400_000 * 365).toISOString(),
      tokenType: 'bearer',
      scope: 'openid qcs.me uaa.user',
    }),
  );
}

/** Handler: successful authorization (no MFA). */
function handleAuthorize() {
  return http.post(`${BASE_URL}/oauth/authorize`, () =>
    HttpResponse.json({ status: 'OK', code: 'test-auth-code' }),
  );
}

/** Handler: GET /userprofiles/me. */
function handleProfile() {
  return http.get(`${BASE_URL}/userprofiles/me`, () =>
    HttpResponse.json({
      id: 'user-123',
      userId: 'uid-456',
      username: 'testuser',
      firstName: 'Test',
      lastName: 'User',
      primaryEmail: 'test@example.com',
      primaryPhone: '555-1234',
      primaryAddress: '123 Main St',
      userType: 'STANDARD',
      createdAt: '2024-01-01T00:00:00Z',
      modifiedAt: '2024-06-01T00:00:00Z',
    }),
  );
}

/** Handler: paginated datasets response. */
function handleDatasets() {
  return http.get(`${BASE_URL}/datasets`, () =>
    HttpResponse.json({
      resources: [
        {
          id: 'ds-first',
          name: 'My Budget',
          ownerId: 'user-123',
          partition: 'p1',
          platform: 'web',
          zipcode: '90210',
          initialized: true,
          isDeleted: false,
          createdAt: '2024-01-01T00:00:00Z',
          modifiedAt: '2024-06-01T00:00:00Z',
          lastAccessedAt: '2024-06-01T00:00:00Z',
          lastSyncedAt: '2024-06-01T00:00:00Z',
          createdByClientId: 'acme_web',
        },
      ],
      metaData: {
        pageSize: 1,
        limit: 1000,
        asOf: '2024-06-01T00:00:00Z',
        lastRefId: 'ref-1',
        currentPage: 1,
        offset: 0,
        totalPages: 1,
        totalSize: 1,
      },
    }),
  );
}

/** A minimal mock TokenStore for testing. */
function createMockTokenStore(
  initial: StoredTokens | null = null,
): TokenStore {
  let stored = initial;
  return {
    get: vi.fn(async () => stored),
    set: vi.fn(async (tokens: StoredTokens) => {
      stored = tokens;
    }),
    clear: vi.fn(async () => {
      stored = null;
    }),
  };
}

describe('SimplifiClient', () => {
  // ---------------------------------------------------------------------------
  // Constructor
  // ---------------------------------------------------------------------------
  describe('constructor', () => {
    it('should create a client with default options', () => {
      const client = new SimplifiClient();
      expect(client).toBeInstanceOf(SimplifiClient);
    });

    it('should accept a custom token store', () => {
      const store = createMockTokenStore();
      const client = new SimplifiClient({ tokenStore: store });
      expect(client).toBeInstanceOf(SimplifiClient);
    });
  });

  // ---------------------------------------------------------------------------
  // login
  // ---------------------------------------------------------------------------
  describe('login', () => {
    it('should authenticate and store tokens', async () => {
      server.use(handleAuthorize(), handleTokenExchange());

      const store = createMockTokenStore();
      const client = new SimplifiClient({ tokenStore: store });

      await client.login('user@test.com', 'password123');

      expect(store.set).toHaveBeenCalledWith(
        expect.objectContaining({
          accessToken: 'test-access-token',
          refreshToken: 'test-refresh-token',
        }),
      );
    });
  });

  // ---------------------------------------------------------------------------
  // loginWithToken
  // ---------------------------------------------------------------------------
  describe('loginWithToken', () => {
    it('should set the access token without refresh capability', async () => {
      const store = createMockTokenStore();
      const client = new SimplifiClient({ tokenStore: store });

      await client.loginWithToken('my-access-token');

      expect(store.set).toHaveBeenCalledWith(
        expect.objectContaining({
          accessToken: 'my-access-token',
        }),
      );
    });

    it('should not include a refresh token', async () => {
      const store = createMockTokenStore();
      const client = new SimplifiClient({ tokenStore: store });

      await client.loginWithToken('my-access-token');

      const setCall = vi.mocked(store.set).mock.calls[0]?.[0];
      expect(setCall?.refreshToken).toBeUndefined();
    });
  });

  // ---------------------------------------------------------------------------
  // workspace
  // ---------------------------------------------------------------------------
  describe('workspace', () => {
    it('should return a Workspace instance', async () => {
      server.use(handleDatasets());

      const client = new SimplifiClient();
      await client.loginWithToken('token');

      const ws = await client.workspace();

      expect(ws).toBeInstanceOf(Workspace);
    });

    it('should return the first workspace when no id is provided', async () => {
      server.use(handleDatasets());

      const client = new SimplifiClient();
      await client.loginWithToken('token');

      const ws = await client.workspace();

      expect(ws.id).toBe('ds-first');
    });

    it('should return a workspace for a specific id', async () => {
      const client = new SimplifiClient();
      await client.loginWithToken('token');

      const ws = await client.workspace('ds-specific-id');

      expect(ws.id).toBe('ds-specific-id');
    });
  });

  // ---------------------------------------------------------------------------
  // getWorkspaces
  // ---------------------------------------------------------------------------
  describe('getWorkspaces', () => {
    it('should return an array of datasets', async () => {
      server.use(handleDatasets());

      const client = new SimplifiClient();
      await client.loginWithToken('token');

      const workspaces = await client.getWorkspaces();

      expect(Array.isArray(workspaces)).toBe(true);
      expect(workspaces[0].id).toBe('ds-first');
      expect(workspaces[0].name).toBe('My Budget');
    });
  });

  // ---------------------------------------------------------------------------
  // getProfile
  // ---------------------------------------------------------------------------
  describe('getProfile', () => {
    it('should return the user profile', async () => {
      server.use(handleProfile());

      const client = new SimplifiClient();
      await client.loginWithToken('token');

      const profile = await client.getProfile();

      expect(profile.id).toBe('user-123');
      expect(profile.firstName).toBe('Test');
    });
  });

  // ---------------------------------------------------------------------------
  // Token refresh
  // ---------------------------------------------------------------------------
  describe('token refresh', () => {
    it('should auto-refresh an expired token when refresh token is available', async () => {
      const expired = new Date(Date.now() - 120_000).toISOString();
      const store = createMockTokenStore({
        accessToken: 'expired-access',
        refreshToken: 'valid-refresh',
        expiresAt: expired,
      });

      // First call: refresh token exchange. Second call: profile request.
      server.use(
        http.post(`${BASE_URL}/oauth/token`, () =>
          HttpResponse.json({
            accessToken: 'fresh-access',
            refreshToken: 'fresh-refresh',
            expires_in: 3599,
            accessTokenExpired: new Date(Date.now() + 3_600_000).toISOString(),
          }),
        ),
        handleProfile(),
      );

      const client = new SimplifiClient({ tokenStore: store });

      const profile = await client.getProfile();

      expect(profile.id).toBe('user-123');
      expect(store.set).toHaveBeenCalledWith(
        expect.objectContaining({
          accessToken: 'fresh-access',
          refreshToken: 'fresh-refresh',
        }),
      );
    });

    it('should throw SimplifiTokenError when token is expired and no refresh token', async () => {
      const expired = new Date(Date.now() - 120_000).toISOString();
      const store = createMockTokenStore({
        accessToken: 'expired-access',
        expiresAt: expired,
      });

      const client = new SimplifiClient({ tokenStore: store });

      await expect(client.getProfile()).rejects.toThrow(SimplifiTokenError);
    });
  });
});
