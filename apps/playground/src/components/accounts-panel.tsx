import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { loadAccounts, selectItem } from '../store/workspace-slice';
import type { Account } from 'simplifi-sdk';
import { LoadingSpinner } from './loading-spinner';

const USD = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

function BalanceBadge({ amount }: { amount: number }) {
  const color = amount >= 0 ? 'text-green-700' : 'text-red-600';
  return <span className={`font-semibold tabular-nums ${color}`}>{USD.format(amount)}</span>;
}

function AccountTypeBadge({ type }: { type: string }) {
  const colors: Record<string, string> = {
    CHECKING: 'bg-blue-100 text-blue-700',
    SAVINGS: 'bg-green-100 text-green-700',
    CREDIT_CARD: 'bg-orange-100 text-orange-700',
    INVESTMENT: 'bg-purple-100 text-purple-700',
    LOAN: 'bg-red-100 text-red-700',
    PROPERTY: 'bg-amber-100 text-amber-700',
  };
  const cls = colors[type] ?? 'bg-gray-100 text-gray-700';
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${cls}`}>
      {type.replace(/_/g, ' ')}
    </span>
  );
}

export function AccountsPanel() {
  const dispatch = useAppDispatch();
  const { data: accounts, status, error } = useAppSelector((s) => s.workspace.accounts);

  useEffect(() => {
    if (status === 'idle') {
      dispatch(loadAccounts());
    }
  }, [dispatch, status]);

  if (status === 'loading') return <LoadingSpinner label="Loading accounts..." />;
  if (status === 'error') {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 text-sm">
        {error}
      </div>
    );
  }
  if (accounts.length === 0) {
    return <p className="text-gray-500 text-center py-12">No accounts found.</p>;
  }

  const totalBalance = accounts.reduce((sum, a) => sum + (a.onlineBalance ?? 0), 0);

  return (
    <div>
      {/* Summary */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 mb-6">
        <div className="flex items-baseline justify-between">
          <div>
            <p className="text-sm text-gray-500">Total Balance</p>
            <p className="text-3xl font-bold text-gray-900">{USD.format(totalBalance)}</p>
          </div>
          <p className="text-sm text-gray-400">{accounts.length} accounts</p>
        </div>
      </div>

      {/* List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 divide-y divide-gray-100">
        {accounts.map((account: Account) => (
          <button
            key={account.id}
            onClick={() =>
              dispatch(selectItem({ type: 'account', data: account as unknown as Record<string, unknown> }))
            }
            className="w-full text-left px-5 py-4 hover:bg-gray-50 transition flex items-center justify-between gap-4 group"
            data-testid={`account-${account.id}`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1">
                <p className="font-medium text-gray-900 truncate">{account.name}</p>
                <AccountTypeBadge type={account.type} />
              </div>
              <p className="text-xs text-gray-400">
                {account.isConnected ? 'Connected' : 'Manual'}
                {account.subType ? ` · ${account.subType}` : ''}
              </p>
            </div>
            <div className="text-right shrink-0">
              <BalanceBadge amount={account.onlineBalance} />
              <p className="text-xs text-gray-400 mt-0.5">Balance</p>
            </div>
            <svg
              className="w-4 h-4 text-gray-300 group-hover:text-gray-500 shrink-0 transition"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        ))}
      </div>
    </div>
  );
}
