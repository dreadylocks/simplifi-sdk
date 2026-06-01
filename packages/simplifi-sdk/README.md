# simplifi-sdk

Unofficial Node.js SDK for [Quicken Simplifi](https://www.quicken.com/simplifi/). Pull your accounts, transactions, categories, and tags programmatically.

> **Node-only.** This library uses [axios](https://axios-http.com/) for HTTP and is technically environment-agnostic, but Quicken's API does not set CORS headers for third-party origins. It will not work from a browser unless you are building a browser extension or Electron app.

## Install

```bash
npm install simplifi-sdk
```

## Quick Start

```typescript
import { SimplifiClient } from 'simplifi-sdk';

const client = new SimplifiClient({
  onMfaRequired: async (info) => {
    // info.channel is "SMS" | "EMAIL" | "VOICE" | "LOG"
    // info.phone / info.email contain masked contact details
    console.log(`MFA code sent via ${info.channel} to ${info.phone}`);
    return prompt('Enter MFA code: ');
  },
});

// Authenticate
await client.login('you@example.com', 'your-password');

// Get a workspace (Quicken calls these "datasets")
const ws = await client.workspace();

// Fetch data
const accounts     = await ws.accounts();
const transactions = await ws.transactions();
const categories   = await ws.categories();
const tags         = await ws.tags();

// Top-level methods
const profile    = await client.getProfile();
const workspaces = await client.getWorkspaces();
```

## Authentication

The SDK impersonates the Quicken Simplifi web app to authenticate against `services.quicken.com`. This is **not** a public API — there are no official docs or rate limits.

### Email + Password (with MFA)

```typescript
const client = new SimplifiClient({
  onMfaRequired: async (info) => {
    // Prompt the user for the code sent to their phone/email
    return readlineSync.question(`MFA code (${info.channel}): `);
  },
});

await client.login('you@example.com', 'your-password');
```

If MFA is triggered and no `onMfaRequired` callback is provided, the SDK throws a `SimplifiMfaError`.

### Pre-existing Token

```typescript
await client.loginWithToken('your-access-token');
```

No refresh capability — when the token expires (~1 hour), you must re-authenticate.

## Token Storage

By default, tokens are stored in memory and lost when the process exits. To persist tokens across sessions, implement the `TokenStore` interface:

```typescript
import { SimplifiClient, TokenStore, StoredTokens } from 'simplifi-sdk';

class FileTokenStore implements TokenStore {
  async get(): Promise<StoredTokens | null> {
    // Read from disk, DB, keychain, etc.
  }
  async set(tokens: StoredTokens): Promise<void> {
    // Write to disk, DB, keychain, etc.
  }
  async clear(): Promise<void> {
    // Delete stored tokens
  }
}

const client = new SimplifiClient({
  tokenStore: new FileTokenStore(),
});
```

The SDK automatically:
- Calls `store.set()` after every login and token refresh
- Calls `store.get()` before the first API call to rehydrate tokens
- Refreshes expired access tokens using the stored refresh token (with a 60-second buffer)
- Falls back to `SimplifiTokenError` if the access token is expired and no refresh token is available

## API Reference

### `SimplifiClient`

| Method | Description |
|---|---|
| `login(email, password)` | Authenticate with credentials + MFA |
| `loginWithToken(token)` | Use a pre-existing access token |
| `workspace(id?)` | Get a `Workspace` for a dataset (defaults to first) |
| `getWorkspaces()` | List all available datasets |
| `getProfile()` | Fetch the authenticated user's profile |

### `Workspace`

All methods handle pagination internally and return the full array.

| Method | Description |
|---|---|
| `accounts()` | All accounts in this workspace |
| `transactions()` | All transactions in this workspace |
| `categories()` | All categories in this workspace |
| `tags()` | All tags in this workspace |

### Error Types

| Error | When |
|---|---|
| `SimplifiAuthError` | Invalid credentials or unexpected auth response |
| `SimplifiMfaError` | MFA required but no callback, or code rejected |
| `SimplifiApiError` | Non-2xx response from a data endpoint (carries `status` and `body`) |
| `SimplifiTokenError` | Token expired with no refresh token available |

All extend `SimplifiError`, which extends `Error`.

## License

MIT
