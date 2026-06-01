import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { loadTags, selectItem } from '../store/workspace-slice';
import type { Tag } from 'simplifi-sdk';
import { LoadingSpinner } from './loading-spinner';

export function TagsPanel() {
  const dispatch = useAppDispatch();
  const { data: tags, status, error } = useAppSelector((s) => s.workspace.tags);

  useEffect(() => {
    if (status === 'idle') {
      dispatch(loadTags());
    }
  }, [dispatch, status]);

  if (status === 'loading') return <LoadingSpinner label="Loading tags..." />;
  if (status === 'error') {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 text-sm">
        {error}
      </div>
    );
  }
  if (tags.length === 0) {
    return <p className="text-gray-500 text-center py-12">No tags found.</p>;
  }

  const sorted = [...tags].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-4 px-5 py-3">
        <p className="text-sm text-gray-500">
          <span className="font-medium text-gray-900">{tags.length}</span> tags
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 divide-y divide-gray-100">
        {sorted.map((tag: Tag) => (
          <button
            key={tag.id}
            onClick={() =>
              dispatch(
                selectItem({
                  type: 'tag',
                  data: tag as unknown as Record<string, unknown>,
                }),
              )
            }
            className="w-full text-left px-5 py-4 hover:bg-gray-50 transition flex items-center justify-between gap-4 group"
          >
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 text-sm font-semibold">
                #
              </span>
              <div>
                <p className="text-sm font-medium text-gray-900">{tag.name}</p>
                <p className="text-xs text-gray-400">{tag.type}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-xs text-gray-400">
                {tag.numberOfUses} use{tag.numberOfUses !== 1 ? 's' : ''}
              </span>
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
  );
}
