## 0.1.0 (2026-06-01)

### 🚀 Features

- **SimplifiClient** — OAuth authentication with PKCE, device fingerprinting, automatic token refresh, and MFA support
- **Workspace** — scoped data access for accounts, transactions, categories, and tags
- **Auto-pagination** — transparently fetches all pages for large result sets
- **Rich TypeScript types** — union literals (`AccountType`, `TransactionSource`, `TransactionState`, etc.) with `(string & {})` for forward compatibility, plus extensive JSDoc on every field
- **Utility helpers** — `isRealTransaction`, `isProjectedTransaction`, `isPostedTransaction`, `isPendingTransaction`, `displayBalance`, `isLiabilityAccount`, `isAssetAccount`, `isExpenseCategory`, `isIncomeCategory`, `isTransferCategory`
- **Error hierarchy** — `SimplifiError`, `AuthError`, `MfaError`, `ApiError`, `PaginationError` with structured context
- **TokenStore interface** — pluggable token persistence (ships with `InMemoryTokenStore`)

### 🧪 Testing

- 78 unit tests covering auth, client, workspace, paginator, errors, token store, and utilities
- MSW-based HTTP mocking for realistic API simulation

### ❤️ Thank You

- Claude Opus 4.6
- dreadylocks
