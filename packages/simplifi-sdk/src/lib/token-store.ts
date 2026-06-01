import type { StoredTokens, TokenStore } from './types.js';

/**
 * Default in-memory token store.
 *
 * Tokens are lost when the process exits. Consumers who need persistence
 * should implement {@link TokenStore} and pass it via
 * `SimplifiClientOptions.tokenStore`.
 */
export class InMemoryTokenStore implements TokenStore {
  private _tokens: StoredTokens | null = null;

  /** Retrieve the currently stored tokens, or `null` if none exist. */
  async get(): Promise<StoredTokens | null> {
    if (this._tokens === null) return null;
    return { ...this._tokens };
  }

  /** Store a new set of tokens, replacing any previous value. */
  async set(tokens: StoredTokens): Promise<void> {
    this._tokens = { ...tokens };
  }

  /** Remove all stored tokens. */
  async clear(): Promise<void> {
    this._tokens = null;
  }
}
