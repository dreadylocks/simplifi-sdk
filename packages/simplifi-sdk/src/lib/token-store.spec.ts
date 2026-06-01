import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryTokenStore } from './token-store.js';
import type { StoredTokens } from './types.js';

describe('InMemoryTokenStore', () => {
  let store: InMemoryTokenStore;

  beforeEach(() => {
    store = new InMemoryTokenStore();
  });

  it('should return null when no tokens have been stored', async () => {
    const result = await store.get();
    expect(result).toBeNull();
  });

  it('should store and retrieve tokens', async () => {
    const tokens: StoredTokens = {
      accessToken: 'access-123',
      refreshToken: 'refresh-456',
      expiresAt: '2025-01-01T00:00:00Z',
    };

    await store.set(tokens);
    const result = await store.get();

    expect(result).toEqual(tokens);
  });

  it('should overwrite previously stored tokens', async () => {
    const first: StoredTokens = { accessToken: 'old-token' };
    const second: StoredTokens = {
      accessToken: 'new-token',
      refreshToken: 'new-refresh',
    };

    await store.set(first);
    await store.set(second);
    const result = await store.get();

    expect(result).toEqual(second);
  });

  it('should return null after clear', async () => {
    await store.set({ accessToken: 'doomed' });
    await store.clear();

    const result = await store.get();
    expect(result).toBeNull();
  });

  it('should not throw when clearing an empty store', async () => {
    await expect(store.clear()).resolves.toBeUndefined();
  });

  it('should return a copy, not a reference to internal state', async () => {
    const tokens: StoredTokens = { accessToken: 'original' };
    await store.set(tokens);

    const retrieved = await store.get();
    expect(retrieved).not.toBe(tokens);
    expect(retrieved).toEqual(tokens);
  });
});
