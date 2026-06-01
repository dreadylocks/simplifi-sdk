import { useState, type FormEvent } from 'react';
import type { MfaChallenge } from 'simplifi-sdk';
import { useAppDispatch } from '../store/hooks';
import { submitMfa, logout } from '../store/auth-slice';

interface MfaModalProps {
  info: MfaChallenge;
}

export function MfaModal({ info }: MfaModalProps) {
  const dispatch = useAppDispatch();
  const [code, setCode] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (code.trim()) {
      dispatch(submitMfa({ code: code.trim() }));
    }
  }

  function handleCancel() {
    dispatch(logout());
  }

  const channelLabel =
    info.channel === 'SMS'
      ? `SMS to ${info.phone ?? 'your phone'}`
      : info.channel === 'EMAIL'
        ? `email to ${info.email ?? 'your address'}`
        : info.channel === 'VOICE'
          ? `voice call to ${info.phone ?? 'your phone'}`
          : info.channel;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-sm">
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          Verification Required
        </h2>
        <p className="text-sm text-gray-600 mb-6">
          A code has been sent via {channelLabel}. Enter it below to continue.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Enter 6-digit code"
            data-testid="mfa-code-input"
            className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-center text-xl tracking-[0.3em] font-mono text-gray-900 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
          />

          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleCancel}
              className="flex-1 border border-gray-300 text-gray-700 rounded-lg py-2.5 font-medium hover:bg-gray-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!code.trim()}
              data-testid="mfa-submit"
              className="flex-1 bg-indigo-600 text-white rounded-lg py-2.5 font-semibold hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Verify
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
