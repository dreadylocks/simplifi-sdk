import { useAppDispatch, useAppSelector } from '../store/hooks';
import { clearSelectedItem } from '../store/workspace-slice';

/** Pretty-print a value for display. */
function formatValue(value: unknown): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value, null, 2);
  return String(value);
}

/** Humanize a camelCase or snake_case key. */
function formatKey(key: string): string {
  return key
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function DetailModal() {
  const dispatch = useAppDispatch();
  const selectedItem = useAppSelector((s) => s.workspace.selectedItem);

  if (!selectedItem) return null;

  const entries = Object.entries(selectedItem.data).filter(
    ([key]) => key !== '__proto__',
  );

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={() => dispatch(clearSelectedItem())}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-900 capitalize">
            {selectedItem.type} Details
          </h2>
          <button
            onClick={() => dispatch(clearSelectedItem())}
            className="text-gray-400 hover:text-gray-600 text-xl leading-none"
            data-testid="detail-close"
          >
            &times;
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-6 py-4 flex-1">
          <dl className="space-y-3">
            {entries.map(([key, value]) => (
              <div key={key} className="grid grid-cols-[140px_1fr] gap-2">
                <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide pt-0.5">
                  {formatKey(key)}
                </dt>
                <dd className="text-sm text-gray-900 break-all font-mono whitespace-pre-wrap">
                  {formatValue(value)}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200">
          <button
            onClick={() => dispatch(clearSelectedItem())}
            className="w-full border border-gray-300 text-gray-700 rounded-lg py-2 font-medium hover:bg-gray-50 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
