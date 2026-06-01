import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { logout } from '../store/auth-slice';
import {
  loadWorkspaces,
  resetAll,
} from '../store/workspace-slice';
import { AccountsPanel } from './accounts-panel';
import { TransactionsPanel } from './transactions-panel';
import { CategoriesPanel } from './categories-panel';
import { TagsPanel } from './tags-panel';
import { DetailModal } from './detail-modal';
import { LoadingSpinner } from './loading-spinner';

type Tab = 'accounts' | 'transactions' | 'categories' | 'tags';

const tabs: { key: Tab; label: string }[] = [
  { key: 'accounts', label: 'Accounts' },
  { key: 'transactions', label: 'Transactions' },
  { key: 'categories', label: 'Categories' },
  { key: 'tags', label: 'Tags' },
];

export function Dashboard() {
  const dispatch = useAppDispatch();
  const profile = useAppSelector((s) => s.auth.profile);
  const { workspaces, selectedWorkspaceId, accounts, transactions, categories, tags } =
    useAppSelector((s) => s.workspace);
  const selectedItem = useAppSelector((s) => s.workspace.selectedItem);
  const [activeTab, setActiveTab] = useState<Tab>('accounts');

  // Load workspaces on mount
  useEffect(() => {
    if (workspaces.status === 'idle') {
      dispatch(loadWorkspaces());
    }
  }, [dispatch, workspaces.status]);

  function handleLogout() {
    dispatch(resetAll());
    dispatch(logout());
  }

  function tabCount(tab: Tab): number | null {
    const resource = { accounts, transactions, categories, tags }[tab];
    return resource.status === 'loaded' ? resource.data.length : null;
  }

  if (workspaces.status === 'loading') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner label="Loading workspaces..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-sm font-bold">
              S
            </div>
            <h1 className="text-lg font-bold text-gray-900">
              Simplifi Playground
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {selectedWorkspaceId && (
              <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full font-mono">
                {selectedWorkspaceId}
              </span>
            )}

            {profile && (
              <span className="text-sm text-gray-600">
                {profile.firstName} {profile.lastName}
              </span>
            )}

            <button
              onClick={handleLogout}
              className="text-sm text-red-600 hover:text-red-700 font-medium transition"
              data-testid="logout-btn"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Tab Navigation */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6">
          <nav className="flex gap-1" data-testid="tab-nav">
            {tabs.map(({ key, label }) => {
              const isActive = activeTab === key;
              const count = tabCount(key);
              return (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  data-testid={`tab-${key}`}
                  className={`px-4 py-3 text-sm font-medium border-b-2 transition ${
                    isActive
                      ? 'border-indigo-600 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  {label}
                  {count !== null && (
                    <span
                      className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${
                        isActive
                          ? 'bg-indigo-100 text-indigo-600'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Content */}
      <main className="max-w-7xl mx-auto p-6">
        {activeTab === 'accounts' && <AccountsPanel />}
        {activeTab === 'transactions' && <TransactionsPanel />}
        {activeTab === 'categories' && <CategoriesPanel />}
        {activeTab === 'tags' && <TagsPanel />}
      </main>

      {/* Detail Modal */}
      {selectedItem && <DetailModal />}
    </div>
  );
}
