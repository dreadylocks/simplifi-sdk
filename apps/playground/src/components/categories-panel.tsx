import { useEffect, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { loadCategories, selectItem } from '../store/workspace-slice';
import type { Category } from 'simplifi-sdk';
import { LoadingSpinner } from './loading-spinner';

export function CategoriesPanel() {
  const dispatch = useAppDispatch();
  const { data: categories, status, error } = useAppSelector(
    (s) => s.workspace.categories,
  );

  useEffect(() => {
    if (status === 'idle') {
      dispatch(loadCategories());
    }
  }, [dispatch, status]);

  // Group categories by categoryType
  const grouped = useMemo(() => {
    const groups: Record<string, Category[]> = {};
    for (const cat of categories) {
      const key = cat.categoryType || 'OTHER';
      if (!groups[key]) groups[key] = [];
      groups[key].push(cat);
    }
    return Object.entries(groups)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([type, cats]) => ({
        type,
        categories: [...cats].sort((a, b) => a.name.localeCompare(b.name)),
      }));
  }, [categories]);

  if (status === 'loading')
    return <LoadingSpinner label="Loading categories..." />;
  if (status === 'error') {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 text-sm">
        {error}
      </div>
    );
  }
  if (categories.length === 0) {
    return (
      <p className="text-gray-500 text-center py-12">No categories found.</p>
    );
  }

  const typeColors: Record<string, string> = {
    INCOME: 'bg-green-100 text-green-700 border-green-200',
    EXPENSE: 'bg-red-100 text-red-700 border-red-200',
    TRANSFER: 'bg-blue-100 text-blue-700 border-blue-200',
    OTHER: 'bg-gray-100 text-gray-700 border-gray-200',
  };

  return (
    <div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-4 px-5 py-3">
        <p className="text-sm text-gray-500">
          <span className="font-medium text-gray-900">{categories.length}</span>{' '}
          categories across{' '}
          <span className="font-medium text-gray-900">{grouped.length}</span>{' '}
          types
        </p>
      </div>

      <div className="space-y-6">
        {grouped.map(({ type, categories: cats }) => (
          <div key={type}>
            <div className="flex items-center gap-2 mb-3">
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                  typeColors[type] ?? typeColors['OTHER']
                }`}
              >
                {type}
              </span>
              <span className="text-xs text-gray-400">{cats.length}</span>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 divide-y divide-gray-100">
              {cats.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() =>
                    dispatch(
                      selectItem({
                        type: 'category',
                        data: cat as unknown as Record<string, unknown>,
                      }),
                    )
                  }
                  className="w-full text-left px-5 py-3 hover:bg-gray-50 transition flex items-center justify-between gap-4 group"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {cat.name}
                    </p>
                    {cat.parentId && (
                      <p className="text-xs text-gray-400 mt-0.5">
                        Parent: {cat.parentId}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {cat.isBusiness && (
                      <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">
                        Business
                      </span>
                    )}
                    <svg
                      className="w-4 h-4 text-gray-300 group-hover:text-gray-500 transition"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
