import type { AxiosRequestConfig, AxiosResponse } from 'axios';

// ---------------------------------------------------------------------------
// Token storage
// ---------------------------------------------------------------------------

/** Tokens persisted by a TokenStore implementation. */
export interface StoredTokens {
  accessToken: string;
  refreshToken?: string;
  /** ISO-8601 timestamp. Considered expired 60 s before this time. */
  expiresAt?: string;
}

/**
 * Pluggable persistence for auth tokens.
 *
 * The SDK ships an {@link InMemoryTokenStore} (the default).
 * Consumers can implement this interface to persist tokens to disk, a
 * database, Redis, an encrypted keychain, etc.
 */
export interface TokenStore {
  get(): Promise<StoredTokens | null>;
  set(tokens: StoredTokens): Promise<void>;
  clear(): Promise<void>;
}

// ---------------------------------------------------------------------------
// Client options
// ---------------------------------------------------------------------------

/** Options accepted by the {@link SimplifiClient} constructor. */
export interface SimplifiClientOptions {
  /** Custom token store. Defaults to {@link InMemoryTokenStore}. */
  tokenStore?: TokenStore;

  /**
   * Callback invoked when the Quicken backend requires an MFA code.
   * Must return the code entered by the user (e.g. from SMS / email).
   *
   * If omitted and MFA is triggered, the SDK throws a
   * {@link SimplifiMfaError}.
   */
  onMfaRequired?: (info: MfaChallenge) => Promise<string>;

  /** Override the base URL for all API calls. */
  baseUrl?: string;
}

// ---------------------------------------------------------------------------
// Internal request helpers
// ---------------------------------------------------------------------------

/**
 * A function that performs an authenticated HTTP request.
 * Used internally to decouple Workspace from the Client's auth logic.
 */
export type AuthenticatedRequestFn = <T = unknown>(
  config: AxiosRequestConfig,
) => Promise<AxiosResponse<T>>;

// ---------------------------------------------------------------------------
// Auth – request / response shapes
// ---------------------------------------------------------------------------

/** MFA notification channel types supported by the Quicken backend. */
export type MfaChannelType = 'SMS' | 'VOICE' | 'EMAIL' | 'LOG';

/** Information passed to the `onMfaRequired` callback. */
export interface MfaChallenge {
  channel: MfaChannelType;
  /** Masked phone number, e.g. "********2833" */
  phone?: string;
  /** Masked email, e.g. "s********s@gmail.com" */
  email?: string;
  /** Server-assigned MFA session identifier */
  mfaId?: string;
}

export interface AuthorizeRequest {
  clientId: string;
  mfaChannel: MfaChannelType | null;
  mfaCode: string | null;
  password: string;
  redirectUri: string;
  responseType: string;
  threatMetrixRequestId: string | null;
  threatMetrixSessionId: string;
  username: string;
}

export interface AuthorizeResponse {
  status: string;
  /** Authorization code (present on successful auth) */
  code?: string;
  redirectUri?: string;
  /** MFA channel type — "SMS" on challenge, "LOG" on success */
  mfaChannel?: MfaChannelType;
  /** Masked phone number, e.g. "********2833" (MFA challenge only) */
  phone?: string;
  /** Masked email, e.g. "s********s@gmail.com" (MFA challenge only) */
  email?: string;
  /** Server-assigned MFA session identifier (MFA challenge only) */
  mfaId?: string;
  /** Whether special consent is required */
  specialConsentRequired?: boolean;
  /** Quicken user ID */
  qcsId?: string;
}

export interface TokenRequest {
  clientId: string;
  clientSecret: string;
  grantType: string;
  code?: string;
  refreshToken?: string;
  redirectUri: string;
}

/**
 * Response from `/oauth/token`.
 *
 * The API returns both snake_case and camelCase variants for the core
 * fields (e.g. `access_token` and `accessToken`). We capture both so
 * the SDK works regardless of which the server sends.
 */
export interface TokenResponse {
  // camelCase variants
  accessToken: string;
  refreshToken?: string;
  tokenType?: string;

  // snake_case variants (same values)
  access_token?: string;
  refresh_token?: string;
  token_type?: string;

  /** Access token TTL in seconds (e.g. 3599 ≈ 1 hour) */
  expires_in?: number;
  /** ISO-8601 timestamp when the access token expires */
  accessTokenExpired?: string;
  /** ISO-8601 timestamp when the refresh token expires */
  refreshTokenExpired?: string;

  /** OAuth scopes granted, space-separated */
  scope?: string;

  surveyRequested?: boolean;
  syncSurveyRequested?: boolean;
}

// ---------------------------------------------------------------------------
// API resources – shared enums / unions
// ---------------------------------------------------------------------------

export interface PaginatedResponse<T> {
  resources: T[];
  metaData: {
    pageSize: number;
    limit: number;
    nextLink?: string | null;
    asOf: string;
    lastRefId: string;
    currentPage: number;
    offset: number;
    totalPages: number;
    totalSize: number;
  };
}

// -- Account ----------------------------------------------------------------

/**
 * Known account types.
 *
 * The `(string & {})` tail allows unknown values the API may return in
 * the future while still providing autocomplete for known values.
 */
export type AccountType =
  | 'CHECKING'
  | 'SAVINGS'
  | 'CREDIT_CARD'
  | 'INVESTMENT'
  | 'LOAN'
  | 'PROPERTY'
  | 'CASH'
  | 'OTHER'
  | (string & {});

// -- Transaction ------------------------------------------------------------

/**
 * Where a transaction originated.
 *
 * - `ONLINE` — synced from the financial institution.
 * - `MANUAL` — entered by the user.
 * - `SCHEDULED_TRANSACTION_PENDING` — projected future entry generated
 *   from a recurring schedule (used by the Spending Plan). **Not a real
 *   transaction.**
 * - `SCHEDULED_TRANSACTION_POSTED` — a scheduled transaction that has
 *   been posted by the institution.
 */
export type TransactionSource =
  | 'ONLINE'
  | 'MANUAL'
  | 'SCHEDULED_TRANSACTION_PENDING'
  | 'SCHEDULED_TRANSACTION_POSTED'
  | (string & {});

/**
 * The semantic type of a transaction.
 *
 * - `DEBIT` — money out.
 * - `CREDIT` — money in.
 * - `CASH_FLOW` — a projected entry for budgeting purposes,
 *   **not** a real debit/credit. Typically paired with
 *   `source: 'SCHEDULED_TRANSACTION_PENDING'`.
 */
export type TransactionType =
  | 'DEBIT'
  | 'CREDIT'
  | 'CASH_FLOW'
  | (string & {});

/**
 * Lifecycle state of a transaction.
 *
 * - `POSTED` — settled at the institution.
 * - `PENDING` — authorized but not yet settled.
 * - `CLEARED` — manually reconciled by the user.
 */
export type TransactionState =
  | 'POSTED'
  | 'PENDING'
  | 'CLEARED'
  | (string & {});

/**
 * Whether this transaction has been matched to another entry
 * (e.g. a scheduled transaction matched to a real one).
 */
export type TransactionMatchState =
  | 'NONE'
  | 'NOT_MATCHED'
  | 'MATCHED'
  | (string & {});

/**
 * Chart-of-accounts reference on a transaction (category or transfer).
 * `null` when uncategorized.
 */
export interface TransactionCoa {
  /** `CATEGORY` for a spending/income category, `TRANSFER` for an
   *  inter-account transfer. */
  type: 'CATEGORY' | 'TRANSFER' | (string & {});
  /** ID of the referenced category or account. */
  id: string;
}

// -- Category ---------------------------------------------------------------

/** Whether a category tracks spending or earnings. */
export type CategoryType =
  | 'EXPENSE'
  | 'INCOME'
  | 'TRANSFER'
  | (string & {});

/** Personal vs. business classification for a category. */
export type CategoryUsageType =
  | 'PERSONAL'
  | 'BUSINESS'
  | (string & {});

// -- Tag --------------------------------------------------------------------

/**
 * Tag origin.
 *
 * - `USER` — created by the user.
 * - `SYSTEM` — auto-generated by Simplifi.
 */
export type TagType =
  | 'USER'
  | 'SYSTEM'
  | (string & {});

// ---------------------------------------------------------------------------
// API resources – interfaces
// ---------------------------------------------------------------------------

/** Response from `GET /userprofiles/me` (not paginated). */
export interface UserProfile {
  id: string;
  userId: string;
  username: string;
  firstName: string;
  lastName: string;
  primaryEmail: string;
  primaryPhone: string;
  primaryAddress: string;
  userType: string;
  createdAt: string;
  modifiedAt: string;
  [key: string]: unknown;
}

/** Quicken calls these "datasets". We expose them as workspaces. */
export interface Dataset {
  id: string;
  name: string;
  ownerId: string;
  partition: string;
  platform: string;
  zipcode: string;
  initialized: boolean;
  isDeleted: boolean;
  createdAt: string;
  modifiedAt: string;
  lastAccessedAt: string;
  lastSyncedAt: string;
  createdByClientId: string;
  [key: string]: unknown;
}

export interface Account {
  id: string;
  name: string;
  /** Primary account classification (e.g. `CHECKING`, `LOAN`). */
  type: AccountType;
  /** More specific classification (e.g. `MORTGAGE` for a `LOAN`). */
  subType: string;
  currency: string;

  /**
   * Internally computed balance. **May lag behind `onlineBalance`** for
   * loans and recently-updated accounts. Prefer {@link onlineBalance}
   * for display purposes.
   */
  normalizedBalance: number;

  /**
   * Balance reported by the financial institution — the most current
   * value available. Use this for display in most cases.
   */
  onlineBalance: number;

  /** ISO-8601 timestamp of the last institution balance update. */
  onlineBalanceAt: string;

  /**
   * User-set or manually reconciled balance. The companion field
   * `balanceAsOfOn` may be `1970-01-01` if never manually set.
   */
  balanceAsOf: number;

  /** Date the `balanceAsOf` was recorded (`YYYY-MM-DD`). */
  balanceAsOfOn: string;

  isConnected: boolean;
  isIgnored: boolean;
  isNew: boolean;
  isNotSynced: boolean;
  isExcludedFromBudgets: boolean;
  isExcludedFromReports: boolean;
  isIncludePendingTransactions: boolean;
  isA2ABannerDismissed: boolean;
  institutionLoginId: string;
  lastSuccessfulRefreshAt: string;
  /** Interest rate (present for loan / credit accounts). */
  interestRate?: number;
  /** ISO-8601 timestamp of the last interest rate update. */
  interestRateAt?: string;
  recurringTxn: boolean | { value: number; unitType: string };
  recurringTxnDays: number;
  clientId: string;
  ownerId: string;
  cpData: unknown;
  dbVersion: number;
  createdAt: string;
  modifiedAt: string;
  [key: string]: unknown;
}

export interface Transaction {
  id: string;
  accountId: string;
  amount: number;
  payee: string;

  /**
   * Semantic type: `DEBIT` (money out), `CREDIT` (money in), or
   * `CASH_FLOW` (projected for budgeting — not a real transaction).
   */
  type: TransactionType;

  /** Lifecycle state: `POSTED`, `PENDING`, or `CLEARED`. */
  state: TransactionState;

  /**
   * Where this transaction originated. Notably,
   * `SCHEDULED_TRANSACTION_PENDING` entries are projected future
   * transactions generated from recurring schedules — they are **not**
   * real bank transactions.
   *
   * @see {@link isRealTransaction} helper in `simplifi-sdk/utils`
   */
  source: TransactionSource;

  /** ISO-8601 date when the transaction was posted (or projected). */
  postedOn: string;

  /**
   * Chart-of-accounts reference (category or transfer target).
   * `null` when uncategorized.
   */
  coa: TransactionCoa | null;

  isBill: boolean;

  /** Whether this transaction has been matched to a scheduled entry. */
  matchState: TransactionMatchState;

  /**
   * If generated from a recurring schedule, the scheduled due date
   * (`YYYY-MM-DD`). Empty string when not from a schedule.
   */
  stDueOn: string;

  /**
   * ID of the recurring schedule model that generated this transaction.
   * Empty string when not from a schedule.
   */
  stModelId: string;

  clientId: string;
  dbVersion: number;
  createdAt: string;
  modifiedAt: string;
  userModifiedAt: string;
  [key: string]: unknown;
}

export interface Tag {
  id: string;
  name: string;
  /** `USER` (user-created) or `SYSTEM` (auto-generated by Simplifi). */
  type: TagType;
  numberOfUses: number;
  clientId: string;
  dbVersion: number;
  createdAt: string;
  modifiedAt: string;
  userModifiedAt: string;
  [key: string]: unknown;
}

export interface Category {
  id: string;
  name: string;
  /** `EXPENSE`, `INCOME`, or `TRANSFER`. */
  categoryType: CategoryType;
  parentId: string;
  knownCategoryId: string;
  knownCategoryIds: unknown;
  /** `PERSONAL` or `BUSINESS`. */
  usageType: CategoryUsageType;
  txfId: string;
  isBusiness: boolean;
  isInvestment: boolean;
  isNotEditable: boolean;
  isNotUserAssignable: boolean;
  isExcludedFromBudgets: boolean;
  isExcludedFromCategoryList: boolean;
  isExcludedFromReports: boolean;
  clientId: string;
  dbVersion: number;
  createdAt: string;
  modifiedAt: string;
  [key: string]: unknown;
}
