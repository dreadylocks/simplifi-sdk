# simplifi-sdk

Unofficial Node.js SDK for [Quicken Simplifi](https://www.quicken.com/simplifi/).

Pull your accounts, transactions, categories, and tags programmatically. Handles authentication (including MFA), automatic token refresh, and pagination.

## Quick Start

```bash
npm install
npm run build
```

### Start the Playground

The playground is a React app for QA-testing the SDK against your real Simplifi account:

```bash
npm run dev
```

Open [http://localhost:4200](http://localhost:4200), sign in with your Simplifi credentials, and browse your accounts, transactions, categories, and tags. The SDK runs server-side (in Vite middleware) so there are no CORS issues. Your session survives page refreshes.

### Use the SDK in Code

```typescript
import { SimplifiClient } from 'simplifi-sdk';

const client = new SimplifiClient({
  onMfaRequired: async (info) => {
    console.log(`MFA code sent via ${info.channel}`);
    return prompt('Enter code: ');
  },
});

await client.login('you@example.com', 'your-password');

const ws = await client.workspace();
const transactions = await ws.transactions();
```

See the [package README](./packages/simplifi-sdk/README.md) for full API documentation.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the playground at localhost:4200 |
| `npm run build` | Build all packages |
| `npm test` | Run all unit tests |
| `npm run test:sdk` | Run SDK unit tests only |
| `npm run test:e2e` | Run playground Playwright E2E tests |
| `npm run lint` | Lint all packages |
| `npm run check` | Build + test + lint everything |

## Packages

| Package | Description |
|---|---|
| [`simplifi-sdk`](./packages/simplifi-sdk/) | Core SDK library |
| [`playground`](./apps/playground/) | React app for QA testing the SDK |
| [`playground-e2e`](./apps/playground-e2e/) | Playwright E2E tests for the playground |

## Project Structure

```
simplifi-sdk/
  packages/
    simplifi-sdk/             # Core SDK library
      src/
        index.ts              # Public API exports
        lib/
          client.ts           # SimplifiClient class
          workspace.ts        # Workspace (scoped data access)
          auth.ts             # OAuth auth flow + MFA
          token-store.ts      # TokenStore interface + InMemoryTokenStore
          paginator.ts        # Auto-pagination helper
          errors.ts           # Error hierarchy
          types.ts            # TypeScript types (union types, JSDoc)
          utils.ts            # Opt-in helpers (filtering, balance display)
  apps/
    playground/               # React QA playground
      server/
        api-plugin.ts         # Vite middleware (runs SDK server-side)
      src/
        store/                # Redux Toolkit (auth, workspace slices)
        components/           # React components (login, dashboard, panels)
    playground-e2e/           # Playwright E2E tests
```

## Contributing

1. Fork and clone the repo
2. `npm install`
3. Create a branch for your feature
4. Write tests first (TDD) -- `npm run test:sdk`
5. Implement until tests pass
6. Run `npm run check` to verify everything
7. Open a PR

## Disclaimer

This is an **unofficial** library. It works by impersonating the Quicken Simplifi web application. There is no public API, no official documentation, and no guarantee of stability. Use at your own risk.

## License

MIT
