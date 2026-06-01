/**
 * Vite plugin that runs the Simplifi SDK server-side.
 *
 * The SDK must execute in Node.js because the Quicken API rejects
 * browser-origin requests (CORS 403). This plugin adds Express-style
 * middleware to the Vite dev server, exposing a REST API that the
 * React frontend consumes via plain `fetch()`.
 *
 * Endpoints:
 *   POST /api/auth/login    { email, password } -> LoginResult
 *   POST /api/auth/mfa      { code }            -> MfaResult
 *   POST /api/auth/logout                       -> { status: 'ok' }
 *   GET  /api/profile                           -> UserProfile
 *   GET  /api/workspaces                        -> Dataset[]
 *   GET  /api/accounts                          -> Account[]
 *   GET  /api/transactions                      -> Transaction[]
 *   GET  /api/categories                        -> Category[]
 *   GET  /api/tags                              -> Tag[]
 */
import type { Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { SimplifiClient, isRealTransaction } from 'simplifi-sdk';
import type { MfaChallenge, Workspace } from 'simplifi-sdk';

// ---------------------------------------------------------------------------
// Session state (single-user dev server)
// ---------------------------------------------------------------------------

let client: SimplifiClient | null = null;
let workspace: Workspace | null = null;
let mfaResolver: ((code: string) => void) | null = null;
let loginPromise: Promise<void> | null = null;

function resetSession(): void {
  client = null;
  workspace = null;
  mfaResolver = null;
  loginPromise = null;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    req.on('error', reject);
  });
}

async function parseJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const raw = await readBody(req);
  return raw ? JSON.parse(raw) : {};
}

function json(res: ServerResponse, status: number, data: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

// ---------------------------------------------------------------------------
// Route handler
// ---------------------------------------------------------------------------

async function handleApiRequest(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const url = req.url ?? '';
  const method = req.method ?? 'GET';

  // ---- Auth routes --------------------------------------------------------

  if (url === '/api/auth/login' && method === 'POST') {
    const body = await parseJson(req);
    const email = body.email as string;
    const password = body.password as string;

    if (!email || !password) {
      return json(res, 400, { error: 'Email and password are required' });
    }

    // Reset any previous session
    resetSession();

    // Create a deferred that fires when MFA is needed
    let mfaChallengeResolve: (info: MfaChallenge) => void;
    const mfaChallengePromise = new Promise<MfaChallenge>((resolve) => {
      mfaChallengeResolve = resolve;
    });

    client = new SimplifiClient({
      onMfaRequired: async (info) => {
        // Signal that MFA is needed (wakes up the race below)
        mfaChallengeResolve(info);
        // Return a promise that the /api/auth/mfa handler will resolve
        return new Promise<string>((resolve) => {
          mfaResolver = resolve;
        });
      },
    });

    loginPromise = client.login(email, password);

    // Race: either login completes (no MFA) or MFA callback fires first
    const result = await Promise.race([
      loginPromise.then(() => ({ type: 'done' as const })),
      mfaChallengePromise.then((info) => ({ type: 'mfa' as const, info })),
    ]);

    if (result.type === 'mfa') {
      return json(res, 200, {
        status: 'mfa-required',
        mfaInfo: result.info,
      });
    }

    // Login completed without MFA
    loginPromise = null;
    const profile = await client.getProfile();
    return json(res, 200, { status: 'authenticated', profile });
  }

  if (url === '/api/auth/mfa' && method === 'POST') {
    const body = await parseJson(req);
    const code = body.code as string;

    if (!code) {
      return json(res, 400, { error: 'MFA code is required' });
    }
    if (!mfaResolver || !loginPromise || !client) {
      return json(res, 400, { error: 'No pending MFA challenge' });
    }

    // Resolve the MFA promise → lets client.login() continue
    mfaResolver(code);
    mfaResolver = null;

    // Wait for login to complete
    await loginPromise;
    loginPromise = null;

    const profile = await client.getProfile();
    return json(res, 200, { status: 'authenticated', profile });
  }

  if (url === '/api/auth/logout' && method === 'POST') {
    resetSession();
    return json(res, 200, { status: 'ok' });
  }

  // Session check (survives page refresh since the Vite process keeps running)
  if (url === '/api/auth/status' && method === 'GET') {
    if (!client) {
      return json(res, 200, { authenticated: false });
    }
    try {
      const profile = await client.getProfile();
      return json(res, 200, { authenticated: true, profile });
    } catch {
      // Token expired or invalid — clean up
      resetSession();
      return json(res, 200, { authenticated: false });
    }
  }

  // ---- Authenticated routes -----------------------------------------------

  if (!client) {
    return json(res, 401, { error: 'Not authenticated' });
  }

  if (url === '/api/profile' && method === 'GET') {
    const profile = await client.getProfile();
    return json(res, 200, profile);
  }

  if (url === '/api/workspaces' && method === 'GET') {
    const workspaces = await client.getWorkspaces();
    return json(res, 200, workspaces);
  }

  // Workspace-scoped data (lazily create workspace from first dataset)
  if (!workspace) {
    workspace = await client.workspace();
  }

  if (url === '/api/accounts' && method === 'GET') {
    const accounts = await workspace.accounts();
    return json(res, 200, accounts);
  }

  if (url === '/api/transactions' && method === 'GET') {
    const all = await workspace.transactions();
    // Exclude projected cash-flow entries (scheduled/recurring future
    // transactions that Simplifi generates for budgeting). The real app
    // shows these in the Spending Plan, not the transaction list.
    const transactions = all.filter(isRealTransaction);
    return json(res, 200, transactions);
  }

  if (url === '/api/categories' && method === 'GET') {
    const categories = await workspace.categories();
    return json(res, 200, categories);
  }

  if (url === '/api/tags' && method === 'GET') {
    const tags = await workspace.tags();
    return json(res, 200, tags);
  }

  // Unknown /api route — fall through to Vite
  json(res, 404, { error: `Unknown API route: ${method} ${url}` });
}

// ---------------------------------------------------------------------------
// Plugin
// ---------------------------------------------------------------------------

export function simplifiApiPlugin(): Plugin {
  return {
    name: 'simplifi-server-api',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/api/')) {
          return next();
        }

        handleApiRequest(req, res).catch((err: unknown) => {
          const message =
            err instanceof Error ? err.message : 'Internal server error';
          if (!res.headersSent) {
            json(res, 500, { error: message });
          }
        });
      });
    },
  };
}
