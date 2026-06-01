import { test, expect, type Page } from '@playwright/test';

// ---------------------------------------------------------------------------
// Mock data
// ---------------------------------------------------------------------------

const MOCK_PROFILE = {
  id: 'user-e2e',
  userId: 'uid-e2e',
  username: 'e2e@test.com',
  firstName: 'E2E',
  lastName: 'Tester',
  primaryEmail: 'e2e@test.com',
  primaryPhone: '555-0000',
  primaryAddress: '',
  userType: 'STANDARD',
  createdAt: '2024-01-01T00:00:00Z',
  modifiedAt: '2024-06-01T00:00:00Z',
};

const MOCK_WORKSPACES = [
  {
    id: 'ds-e2e',
    name: 'E2E Budget',
    ownerId: 'user-e2e',
    partition: 'p1',
    platform: 'web',
    zipcode: '10001',
    initialized: true,
    isDeleted: false,
    createdAt: '2024-01-01T00:00:00Z',
    modifiedAt: '2024-06-01T00:00:00Z',
    lastAccessedAt: '2024-06-01T00:00:00Z',
    lastSyncedAt: '2024-06-01T00:00:00Z',
    createdByClientId: 'acme_web',
  },
];

const MOCK_ACCOUNTS = [
  {
    id: 'acct-checking',
    name: 'Main Checking',
    type: 'CHECKING',
    subType: '',
    currency: 'USD',
    normalizedBalance: 4250.75,
    onlineBalance: 4250.75,
    onlineBalanceAt: '2024-06-01T00:00:00Z',
    balanceAsOf: 4250.75,
    balanceAsOfOn: '2024-06-01',
    isConnected: true,
    isIgnored: false,
    isNew: false,
    isNotSynced: false,
    isExcludedFromBudgets: false,
    isExcludedFromReports: false,
    isIncludePendingTransactions: true,
    isA2ABannerDismissed: false,
    institutionLoginId: 'inst-1',
    lastSuccessfulRefreshAt: '2024-06-01T00:00:00Z',
    recurringTxn: false,
    recurringTxnDays: 0,
    clientId: 'acme_web',
    ownerId: 'user-e2e',
    cpData: null,
    dbVersion: 1,
    createdAt: '2024-01-01T00:00:00Z',
    modifiedAt: '2024-06-01T00:00:00Z',
  },
  {
    id: 'acct-credit',
    name: 'Rewards Card',
    type: 'CREDIT_CARD',
    subType: '',
    currency: 'USD',
    normalizedBalance: -1200.0,
    onlineBalance: -1200.0,
    onlineBalanceAt: '2024-06-01T00:00:00Z',
    balanceAsOf: -1200.0,
    balanceAsOfOn: '2024-06-01',
    isConnected: true,
    isIgnored: false,
    isNew: false,
    isNotSynced: false,
    isExcludedFromBudgets: false,
    isExcludedFromReports: false,
    isIncludePendingTransactions: false,
    isA2ABannerDismissed: false,
    institutionLoginId: 'inst-2',
    lastSuccessfulRefreshAt: '2024-06-01T00:00:00Z',
    recurringTxn: false,
    recurringTxnDays: 0,
    clientId: 'acme_web',
    ownerId: 'user-e2e',
    cpData: null,
    dbVersion: 1,
    createdAt: '2024-01-01T00:00:00Z',
    modifiedAt: '2024-06-01T00:00:00Z',
  },
];

const MOCK_TRANSACTIONS = [
  {
    id: 'txn-1',
    accountId: 'acct-checking',
    amount: -85.5,
    payee: 'Whole Foods Market',
    type: 'DEBIT',
    state: 'POSTED',
    source: 'ONLINE',
    postedOn: '2024-05-30T00:00:00Z',
    coa: null,
    isBill: false,
    matchState: 'NONE',
    stDueOn: '',
    stModelId: '',
    clientId: 'acme_web',
    dbVersion: 1,
    createdAt: '2024-05-30T00:00:00Z',
    modifiedAt: '2024-05-30T00:00:00Z',
    userModifiedAt: '2024-05-30T00:00:00Z',
  },
  {
    id: 'txn-2',
    accountId: 'acct-checking',
    amount: 3200.0,
    payee: 'Employer Direct Deposit',
    type: 'CREDIT',
    state: 'POSTED',
    source: 'ONLINE',
    postedOn: '2024-05-28T00:00:00Z',
    coa: null,
    isBill: false,
    matchState: 'NONE',
    stDueOn: '',
    stModelId: '',
    clientId: 'acme_web',
    dbVersion: 1,
    createdAt: '2024-05-28T00:00:00Z',
    modifiedAt: '2024-05-28T00:00:00Z',
    userModifiedAt: '2024-05-28T00:00:00Z',
  },
];

const MOCK_CATEGORIES = [
  {
    id: 'cat-1',
    name: 'Groceries',
    categoryType: 'EXPENSE',
    parentId: '',
    knownCategoryId: 'kc-groceries',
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
    clientId: 'acme_web',
    dbVersion: 1,
    createdAt: '2024-01-01T00:00:00Z',
    modifiedAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 'cat-2',
    name: 'Salary',
    categoryType: 'INCOME',
    parentId: '',
    knownCategoryId: 'kc-salary',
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
    clientId: 'acme_web',
    dbVersion: 1,
    createdAt: '2024-01-01T00:00:00Z',
    modifiedAt: '2024-01-01T00:00:00Z',
  },
];

const MOCK_TAGS = [
  {
    id: 'tag-1',
    name: 'Vacation',
    type: 'USER',
    numberOfUses: 12,
    clientId: 'acme_web',
    dbVersion: 1,
    createdAt: '2024-01-01T00:00:00Z',
    modifiedAt: '2024-06-01T00:00:00Z',
    userModifiedAt: '2024-06-01T00:00:00Z',
  },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Set up Playwright route intercepts for the server-side API endpoints. */
async function mockSimplifiApi(page: Page) {
  // Auth: session check (no existing session in E2E)
  await page.route('**/api/auth/status', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ authenticated: false }),
    });
  });

  // Auth: login (always triggers MFA in E2E)
  await page.route('**/api/auth/login', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: 'mfa-required',
        mfaInfo: {
          channel: 'SMS',
          phone: '********0000',
        },
      }),
    });
  });

  // Auth: MFA verification
  await page.route('**/api/auth/mfa', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: 'authenticated',
        profile: MOCK_PROFILE,
      }),
    });
  });

  // Auth: logout
  await page.route('**/api/auth/logout', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ status: 'ok' }),
    });
  });

  // Workspaces
  await page.route('**/api/workspaces', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_WORKSPACES),
    });
  });

  // Accounts
  await page.route('**/api/accounts', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_ACCOUNTS),
    });
  });

  // Transactions
  await page.route('**/api/transactions', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_TRANSACTIONS),
    });
  });

  // Categories
  await page.route('**/api/categories', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_CATEGORIES),
    });
  });

  // Tags
  await page.route('**/api/tags', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_TAGS),
    });
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test.describe('Simplifi Playground', () => {
  test.beforeEach(async ({ page }) => {
    await mockSimplifiApi(page);
  });

  test('shows the login screen on initial load', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Simplifi Playground');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });

  test('full user journey: login with MFA, view data, click details', async ({
    page,
  }) => {
    await page.goto('/');

    // --- Step 1: Fill in login form ---
    await page.fill('input[type="email"]', 'e2e@test.com');
    await page.fill('input[type="password"]', 'test-password');
    await page.click('button[type="submit"]');

    // --- Step 2: MFA modal appears ---
    await expect(page.getByTestId('mfa-code-input')).toBeVisible();
    await expect(page.locator('text=Verification Required')).toBeVisible();

    // Enter MFA code and submit
    await page.getByTestId('mfa-code-input').fill('123456');
    await page.getByTestId('mfa-submit').click();

    // --- Step 3: Dashboard loads ---
    await expect(page.getByTestId('logout-btn')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('text=E2E Tester')).toBeVisible();

    // --- Step 4: Accounts tab is active by default, verify data ---
    await expect(page.getByTestId('tab-nav')).toBeVisible();
    await expect(page.locator('text=Main Checking')).toBeVisible();
    await expect(page.locator('text=Rewards Card')).toBeVisible();
    // Balance is shown
    await expect(page.locator('text=$4,250.75')).toBeVisible();

    // --- Step 5: Click an account to see details ---
    await page.getByTestId('account-acct-checking').click();
    await expect(
      page.locator('h2:has-text("Account Details")'),
    ).toBeVisible();

    // Close detail modal
    await page.getByTestId('detail-close').click();
    await expect(page.locator('text=Account Details')).not.toBeVisible();

    // --- Step 6: Navigate to Transactions tab ---
    await page.getByTestId('tab-transactions').click();
    await expect(page.locator('text=Whole Foods Market')).toBeVisible();
    await expect(
      page.locator('text=Employer Direct Deposit'),
    ).toBeVisible();

    // --- Step 7: Navigate to Categories tab ---
    await page.getByTestId('tab-categories').click();
    await expect(page.locator('text=Groceries')).toBeVisible();
    await expect(page.locator('text=Salary')).toBeVisible();

    // --- Step 8: Navigate to Tags tab ---
    await page.getByTestId('tab-tags').click();
    await expect(page.locator('text=Vacation')).toBeVisible();
    await expect(page.locator('text=12 uses')).toBeVisible();

    // --- Step 9: Logout ---
    await page.getByTestId('logout-btn').click();
    await expect(page.locator('input[type="email"]')).toBeVisible();
  });
});
