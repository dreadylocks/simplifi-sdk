import { describe, it, expect } from 'vitest';
import type { Account, Category, Transaction } from './types.js';
import {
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
} from './utils.js';

// ---------------------------------------------------------------------------
// Factories
// ---------------------------------------------------------------------------

function txn(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 'txn-1',
    accountId: 'acct-1',
    amount: -50,
    payee: 'Test',
    type: 'DEBIT',
    state: 'POSTED',
    source: 'ONLINE',
    postedOn: '2024-06-01T00:00:00Z',
    coa: null,
    isBill: false,
    matchState: 'NONE',
    stDueOn: '',
    stModelId: '',
    clientId: 'web',
    dbVersion: 1,
    createdAt: '2024-06-01T00:00:00Z',
    modifiedAt: '2024-06-01T00:00:00Z',
    userModifiedAt: '2024-06-01T00:00:00Z',
    ...overrides,
  };
}

function acct(overrides: Partial<Account> = {}): Account {
  return {
    id: 'acct-1',
    name: 'Checking',
    type: 'CHECKING',
    subType: '',
    currency: 'USD',
    normalizedBalance: 1000,
    onlineBalance: 1200,
    onlineBalanceAt: '2024-06-01T00:00:00Z',
    balanceAsOf: 0,
    balanceAsOfOn: '1970-01-01',
    isConnected: true,
    isIgnored: false,
    isNew: false,
    isNotSynced: false,
    isExcludedFromBudgets: false,
    isExcludedFromReports: false,
    isIncludePendingTransactions: false,
    isA2ABannerDismissed: false,
    institutionLoginId: 'inst-1',
    lastSuccessfulRefreshAt: '2024-06-01T00:00:00Z',
    recurringTxn: false,
    recurringTxnDays: 0,
    clientId: 'web',
    ownerId: 'user-1',
    cpData: null,
    dbVersion: 1,
    createdAt: '2024-01-01T00:00:00Z',
    modifiedAt: '2024-06-01T00:00:00Z',
    ...overrides,
  };
}

function cat(overrides: Partial<Category> = {}): Category {
  return {
    id: 'cat-1',
    name: 'Groceries',
    categoryType: 'EXPENSE',
    parentId: '',
    knownCategoryId: '',
    knownCategoryIds: null,
    usageType: 'PERSONAL',
    txfId: '',
    isBusiness: false,
    isInvestment: false,
    isNotEditable: false,
    isNotUserAssignable: false,
    isExcludedFromBudgets: false,
    isExcludedFromCategoryList: false,
    isExcludedFromReports: false,
    clientId: 'web',
    dbVersion: 1,
    createdAt: '2024-01-01T00:00:00Z',
    modifiedAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Transaction helpers
// ---------------------------------------------------------------------------

describe('Transaction helpers', () => {
  describe('isRealTransaction', () => {
    it('returns true for ONLINE transactions', () => {
      expect(isRealTransaction(txn({ source: 'ONLINE' }))).toBe(true);
    });

    it('returns true for MANUAL transactions', () => {
      expect(isRealTransaction(txn({ source: 'MANUAL' }))).toBe(true);
    });

    it('returns true for SCHEDULED_TRANSACTION_POSTED', () => {
      expect(
        isRealTransaction(txn({ source: 'SCHEDULED_TRANSACTION_POSTED' })),
      ).toBe(true);
    });

    it('returns false for SCHEDULED_TRANSACTION_PENDING', () => {
      expect(
        isRealTransaction(txn({ source: 'SCHEDULED_TRANSACTION_PENDING' })),
      ).toBe(false);
    });

    it('returns true for unknown source values', () => {
      expect(isRealTransaction(txn({ source: 'FUTURE_VALUE' }))).toBe(true);
    });
  });

  describe('isProjectedTransaction', () => {
    it('returns true only for SCHEDULED_TRANSACTION_PENDING', () => {
      expect(
        isProjectedTransaction(txn({ source: 'SCHEDULED_TRANSACTION_PENDING' })),
      ).toBe(true);
    });

    it('returns false for ONLINE', () => {
      expect(isProjectedTransaction(txn({ source: 'ONLINE' }))).toBe(false);
    });
  });

  describe('isPostedTransaction', () => {
    it('returns true for POSTED', () => {
      expect(isPostedTransaction(txn({ state: 'POSTED' }))).toBe(true);
    });

    it('returns false for PENDING', () => {
      expect(isPostedTransaction(txn({ state: 'PENDING' }))).toBe(false);
    });
  });

  describe('isPendingTransaction', () => {
    it('returns true for PENDING', () => {
      expect(isPendingTransaction(txn({ state: 'PENDING' }))).toBe(true);
    });

    it('returns false for POSTED', () => {
      expect(isPendingTransaction(txn({ state: 'POSTED' }))).toBe(false);
    });
  });
});

// ---------------------------------------------------------------------------
// Account helpers
// ---------------------------------------------------------------------------

describe('Account helpers', () => {
  describe('displayBalance', () => {
    it('returns onlineBalance, not normalizedBalance', () => {
      const account = acct({
        normalizedBalance: -320915,
        onlineBalance: 0,
      });
      expect(displayBalance(account)).toBe(0);
    });
  });

  describe('isLiabilityAccount', () => {
    it('returns true for CREDIT_CARD', () => {
      expect(isLiabilityAccount(acct({ type: 'CREDIT_CARD' }))).toBe(true);
    });

    it('returns true for LOAN', () => {
      expect(isLiabilityAccount(acct({ type: 'LOAN' }))).toBe(true);
    });

    it('returns false for CHECKING', () => {
      expect(isLiabilityAccount(acct({ type: 'CHECKING' }))).toBe(false);
    });

    it('returns false for SAVINGS', () => {
      expect(isLiabilityAccount(acct({ type: 'SAVINGS' }))).toBe(false);
    });

    it('returns false for INVESTMENT', () => {
      expect(isLiabilityAccount(acct({ type: 'INVESTMENT' }))).toBe(false);
    });
  });

  describe('isAssetAccount', () => {
    it('returns true for CHECKING', () => {
      expect(isAssetAccount(acct({ type: 'CHECKING' }))).toBe(true);
    });

    it('returns false for CREDIT_CARD', () => {
      expect(isAssetAccount(acct({ type: 'CREDIT_CARD' }))).toBe(false);
    });
  });
});

// ---------------------------------------------------------------------------
// Category helpers
// ---------------------------------------------------------------------------

describe('Category helpers', () => {
  it('isExpenseCategory returns true for EXPENSE', () => {
    expect(isExpenseCategory(cat({ categoryType: 'EXPENSE' }))).toBe(true);
  });

  it('isExpenseCategory returns false for INCOME', () => {
    expect(isExpenseCategory(cat({ categoryType: 'INCOME' }))).toBe(false);
  });

  it('isIncomeCategory returns true for INCOME', () => {
    expect(isIncomeCategory(cat({ categoryType: 'INCOME' }))).toBe(true);
  });

  it('isIncomeCategory returns false for EXPENSE', () => {
    expect(isIncomeCategory(cat({ categoryType: 'EXPENSE' }))).toBe(false);
  });

  it('isTransferCategory returns true for TRANSFER', () => {
    expect(isTransferCategory(cat({ categoryType: 'TRANSFER' }))).toBe(true);
  });

  it('isTransferCategory returns false for EXPENSE', () => {
    expect(isTransferCategory(cat({ categoryType: 'EXPENSE' }))).toBe(false);
  });
});
