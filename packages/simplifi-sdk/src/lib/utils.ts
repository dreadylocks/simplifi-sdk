/**
 * Utility functions for filtering and interpreting Simplifi API data.
 *
 * The SDK core methods return raw API data. These opt-in helpers
 * encode common interpretations so consumers don't need to learn the
 * Quicken data model from scratch.
 *
 * @module
 */
import type { Account, Category, Transaction } from './types.js';

// ---------------------------------------------------------------------------
// Transaction helpers
// ---------------------------------------------------------------------------

/**
 * Whether a transaction represents a real bank-originated or
 * user-entered entry (as opposed to a projected future entry).
 *
 * Excludes `SCHEDULED_TRANSACTION_PENDING` entries that Simplifi
 * generates for budgeting (Spending Plan). The real Simplifi app
 * shows these separately from the transaction list.
 *
 * @example
 * ```ts
 * const real = transactions.filter(isRealTransaction);
 * ```
 */
export function isRealTransaction(t: Transaction): boolean {
  return t.source !== 'SCHEDULED_TRANSACTION_PENDING';
}

/**
 * Whether a transaction is a projected future entry generated from
 * a recurring schedule. These are used by the Spending Plan and are
 * **not** real bank transactions.
 *
 * @example
 * ```ts
 * const forecast = transactions.filter(isProjectedTransaction);
 * ```
 */
export function isProjectedTransaction(t: Transaction): boolean {
  return t.source === 'SCHEDULED_TRANSACTION_PENDING';
}

/**
 * Whether a transaction has been settled at the financial institution.
 */
export function isPostedTransaction(t: Transaction): boolean {
  return t.state === 'POSTED';
}

/**
 * Whether a transaction is authorized but not yet settled.
 */
export function isPendingTransaction(t: Transaction): boolean {
  return t.state === 'PENDING';
}

// ---------------------------------------------------------------------------
// Account helpers
// ---------------------------------------------------------------------------

/**
 * The balance to display for an account.
 *
 * Returns `onlineBalance` — the most recent value reported by the
 * financial institution. The alternative field `normalizedBalance` is
 * an internally computed value that can lag behind for loans and
 * recently-updated accounts.
 */
export function displayBalance(account: Account): number {
  return account.onlineBalance;
}

/**
 * Whether an account represents a liability (money owed).
 * Currently matches `CREDIT_CARD` and `LOAN` types.
 */
export function isLiabilityAccount(account: Account): boolean {
  return account.type === 'CREDIT_CARD' || account.type === 'LOAN';
}

/**
 * Whether an account represents an asset (money owned).
 * Inverse of {@link isLiabilityAccount}.
 */
export function isAssetAccount(account: Account): boolean {
  return !isLiabilityAccount(account);
}

// ---------------------------------------------------------------------------
// Category helpers
// ---------------------------------------------------------------------------

/**
 * Whether a category tracks spending (expenses).
 */
export function isExpenseCategory(c: Category): boolean {
  return c.categoryType === 'EXPENSE';
}

/**
 * Whether a category tracks earnings (income).
 */
export function isIncomeCategory(c: Category): boolean {
  return c.categoryType === 'INCOME';
}

/**
 * Whether a category represents an inter-account transfer.
 */
export function isTransferCategory(c: Category): boolean {
  return c.categoryType === 'TRANSFER';
}
