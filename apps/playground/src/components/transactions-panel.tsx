import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { loadTransactions, selectItem } from '../store/workspace-slice';
import type { Transaction } from 'simplifi-sdk';
import { LoadingSpinner } from './loading-spinner';

const USD = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function TransactionsPanel() {
  const dispatch = useAppDispatch();
  const { data: transactions, status, error } = useAppSelector(
    (s) => s.workspace.transactions,
  );

  useEffect(() => {
    if (status === 'idle') {
      dispatch(loadTransactions());
    }
  }, [dispatch, status]);

  if (status === 'loading')
    return <LoadingSpinner label="Loading transactions..." />;
  if (status === 'error') {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 text-sm">
        {error}
      </div>
    );
  }
  if (transactions.length === 0) {
    return (
      <p className="text-gray-500 text-center py-12">No transactions found.</p>
    );
  }

  // Sort by postedOn descending (most recent first)
  const sorted = [...transactions].sort(
    (a, b) => new Date(b.postedOn).getTime() - new Date(a.postedOn).getTime(),
  );

  return (
    <div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-4 px-5 py-3 flex items-baseline justify-between">
        <p className="text-sm text-gray-500">
          Showing <span className="font-medium text-gray-900">{transactions.length}</span> transactions
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="grid grid-cols-[100px_1fr_100px_100px] gap-4 px-5 py-3 bg-gray-50 text-xs font-medium text-gray-500 uppercase tracking-wide border-b border-gray-200">
          <span>Date</span>
          <span>Payee</span>
          <span className="text-right">Amount</span>
          <span className="text-right">State</span>
        </div>

        {/* Rows */}
        <div className="divide-y divide-gray-100 max-h-[600px] overflow-y-auto">
          {sorted.map((txn: Transaction) => {
            const isNegative = txn.amount < 0;
            return (
              <button
                key={txn.id}
                onClick={() =>
                  dispatch(
                    selectItem({
                      type: 'transaction',
                      data: txn as unknown as Record<string, unknown>,
                    }),
                  )
                }
                className="w-full text-left grid grid-cols-[100px_1fr_100px_100px] gap-4 px-5 py-3 hover:bg-gray-50 transition group"
                data-testid={`txn-${txn.id}`}
              >
                <span className="text-sm text-gray-500 tabular-nums">
                  {formatDate(txn.postedOn)}
                </span>
                <span className="text-sm text-gray-900 truncate font-medium">
                  {txn.payee || '(No payee)'}
                </span>
                <span
                  className={`text-sm text-right tabular-nums font-semibold ${
                    isNegative ? 'text-red-600' : 'text-green-700'
                  }`}
                >
                  {USD.format(txn.amount)}
                </span>
                <span className="text-xs text-right text-gray-400 capitalize">
                  {txn.state?.toLowerCase()}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
