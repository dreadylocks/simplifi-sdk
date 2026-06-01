// Core client
export { SimplifiClient } from './lib/client.js';
export { Workspace } from './lib/workspace.js';

// Token storage
export { InMemoryTokenStore } from './lib/token-store.js';

// Errors
export {
  SimplifiError,
  SimplifiAuthError,
  SimplifiMfaError,
  SimplifiApiError,
  SimplifiTokenError,
} from './lib/errors.js';

// Utilities — opt-in helpers for filtering & interpreting API data
export {
  isRealTransaction,
  isProjectedTransaction,
  isPostedTransaction,
  isPendingTransaction,
  displayBalance,
  isLiabilityAccount,
  isAssetAccount,
  isExpenseCategory,
  isIncomeCategory,
  isTransferCategory,
} from './lib/utils.js';

// Types
export type {
  SimplifiClientOptions,
  StoredTokens,
  TokenStore,
  MfaChallenge,
  MfaChannelType,
  UserProfile,
  Dataset,
  Account,
  AccountType,
  Transaction,
  TransactionSource,
  TransactionType,
  TransactionState,
  TransactionMatchState,
  TransactionCoa,
  Tag,
  TagType,
  Category,
  CategoryType,
  CategoryUsageType,
} from './lib/types.js';
