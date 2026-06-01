import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from 'vitest';
import axios from 'axios';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import {
  authorize,
  exchangeCode,
  refreshAccessToken,
  BASE_URL,
  CLIENT_ID,
  CLIENT_SECRET,
  REDIRECT_URI,
} from './auth.js';
import { SimplifiAuthError, SimplifiMfaError } from './errors.js';

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

/** Axios instance pointed at the real Quicken base URL (intercepted by msw). */
function createHttp() {
  return axios.create({ baseURL: BASE_URL });
}

describe('authorize', () => {
  it('should return an authorization code on successful login (no MFA)', async () => {
    server.use(
      http.post(`${BASE_URL}/oauth/authorize`, async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>;
        expect(body.clientId).toBe(CLIENT_ID);
        expect(body.username).toBe('user@test.com');
        expect(body.password).toBe('pass123');
        return HttpResponse.json({
          status: 'OK',
          code: 'auth-code-123',
          redirectUri: `${REDIRECT_URI}?code=auth-code-123`,
        });
      }),
    );

    const code = await authorize(createHttp(), 'user@test.com', 'pass123');
    expect(code).toBe('auth-code-123');
  });

  it('should handle MFA flow when callback is provided', async () => {
    let callCount = 0;
    server.use(
      http.post(`${BASE_URL}/oauth/authorize`, async ({ request }) => {
        callCount++;
        const body = (await request.json()) as Record<string, unknown>;
        if (callCount === 1) {
          // First call — trigger MFA
          return HttpResponse.json({
            status: 'MFA code sent',
            mfaChannel: 'SMS',
            phone: '********2833',
            email: 's********s@gmail.com',
            mfaId: '540955458054488064',
          });
        }
        // Second call — verify MFA code was submitted
        expect(body.mfaChannel).toBe('SMS');
        expect(body.mfaCode).toBe('123456');
        return HttpResponse.json({
          status: 'User passed MFA',
          code: 'mfa-code-789',
          redirectUri: `${REDIRECT_URI}?code=mfa-code-789`,
        });
      }),
    );

    const onMfaRequired = vi.fn().mockResolvedValue('123456');

    const code = await authorize(
      createHttp(),
      'user@test.com',
      'pass123',
      onMfaRequired,
    );

    expect(onMfaRequired).toHaveBeenCalledWith({
      channel: 'SMS',
      phone: '********2833',
      email: 's********s@gmail.com',
      mfaId: '540955458054488064',
    });
    expect(code).toBe('mfa-code-789');
  });

  it('should throw SimplifiMfaError when MFA is required but no callback provided', async () => {
    server.use(
      http.post(`${BASE_URL}/oauth/authorize`, () =>
        HttpResponse.json({
          status: 'MFA code sent',
          mfaChannel: 'EMAIL',
        }),
      ),
    );

    await expect(
      authorize(createHttp(), 'user@test.com', 'pass123'),
    ).rejects.toThrow(SimplifiMfaError);
  });

  it('should throw SimplifiAuthError on unexpected status', async () => {
    server.use(
      http.post(`${BASE_URL}/oauth/authorize`, () =>
        HttpResponse.json({ status: 'Account locked' }),
      ),
    );

    await expect(
      authorize(createHttp(), 'user@test.com', 'pass123'),
    ).rejects.toThrow(SimplifiAuthError);
  });

  it('should throw SimplifiAuthError when MFA code is rejected', async () => {
    let callCount = 0;
    server.use(
      http.post(`${BASE_URL}/oauth/authorize`, () => {
        callCount++;
        if (callCount === 1) {
          return HttpResponse.json({
            status: 'MFA code sent',
            mfaChannel: 'SMS',
          });
        }
        return HttpResponse.json({ status: 'MFA failed' });
      }),
    );

    const onMfaRequired = vi.fn().mockResolvedValue('wrong-code');

    await expect(
      authorize(createHttp(), 'user@test.com', 'pass123', onMfaRequired),
    ).rejects.toThrow(SimplifiAuthError);
  });
});

describe('exchangeCode', () => {
  it('should exchange an auth code for tokens', async () => {
    server.use(
      http.post(`${BASE_URL}/oauth/token`, () =>
        HttpResponse.json({
          accessToken: 'access-abc',
          refreshToken: 'refresh-xyz',
          expires_in: 3599,
          accessTokenExpired: '2026-01-01T01:00:00Z',
          refreshTokenExpired: '2029-01-01T00:00:00Z',
          tokenType: 'bearer',
          scope: 'openid qcs.me uaa.user',
        }),
      ),
    );

    const tokens = await exchangeCode(createHttp(), 'auth-code-123');

    expect(tokens.accessToken).toBe('access-abc');
    expect(tokens.refreshToken).toBe('refresh-xyz');
    expect(tokens.expires_in).toBe(3599);
  });

  it('should post with correct client credentials', async () => {
    server.use(
      http.post(`${BASE_URL}/oauth/token`, async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>;
        expect(body.clientId).toBe(CLIENT_ID);
        expect(body.clientSecret).toBe(CLIENT_SECRET);
        expect(body.grantType).toBe('authorization_code');
        expect(body.code).toBe('the-code');
        expect(body.redirectUri).toBe(REDIRECT_URI);
        return HttpResponse.json({ accessToken: 'x' });
      }),
    );

    await exchangeCode(createHttp(), 'the-code');
  });
});

describe('refreshAccessToken', () => {
  it('should exchange a refresh token for new tokens', async () => {
    server.use(
      http.post(`${BASE_URL}/oauth/token`, () =>
        HttpResponse.json({
          accessToken: 'new-access',
          refreshToken: 'new-refresh',
          expires_in: 3599,
        }),
      ),
    );

    const tokens = await refreshAccessToken(createHttp(), 'old-refresh');

    expect(tokens.accessToken).toBe('new-access');
    expect(tokens.refreshToken).toBe('new-refresh');
  });

  it('should post with grantType refresh_token', async () => {
    server.use(
      http.post(`${BASE_URL}/oauth/token`, async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>;
        expect(body.clientId).toBe(CLIENT_ID);
        expect(body.clientSecret).toBe(CLIENT_SECRET);
        expect(body.grantType).toBe('refresh_token');
        expect(body.refreshToken).toBe('my-refresh');
        expect(body.redirectUri).toBe(REDIRECT_URI);
        return HttpResponse.json({ accessToken: 'x' });
      }),
    );

    await refreshAccessToken(createHttp(), 'my-refresh');
  });

  it('should handle response without a new refresh token', async () => {
    server.use(
      http.post(`${BASE_URL}/oauth/token`, () =>
        HttpResponse.json({
          accessToken: 'new-access',
          expires_in: 3599,
        }),
      ),
    );

    const tokens = await refreshAccessToken(createHttp(), 'old-refresh');

    expect(tokens.accessToken).toBe('new-access');
    expect(tokens.refreshToken).toBeUndefined();
  });
});
