import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmActionModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmButtonLabel?: string;
  tone?: 'danger' | 'warning';
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * Guardrail modal for destructive actions (delete / reset) requiring the user
 * to explicitly type "confirm" before any change is applied.
 */
export const ConfirmActionModal: React.FC<ConfirmActionModalProps> = ({
  isOpen,
  title,
  message,
  confirmButtonLabel = 'Confirm',
  tone = 'danger',
  onClose,
  onConfirm,
}) => {
  const [typedText, setTypedText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTypedText('');
    const timer = window.setTimeout(() => inputRef.current?.focus(), 0);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isConfirmed = typedText.trim().toLowerCase() === 'confirm';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfirmed) return;
    onConfirm();
    onClose();
  };

  const iconStyles =
    tone === 'warning'
      ? 'bg-amber-100 text-amber-700'
      : 'bg-rose-100 text-rose-700';

  const confirmBtnStyles =
    tone === 'warning'
      ? 'bg-amber-700 hover:bg-amber-800 text-white'
      : 'bg-rose-700 hover:bg-rose-800 text-white';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-stone-950/55 backdrop-blur-xs sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-action-title"
        className="bg-white rounded-t-2xl sm:rounded-2xl border border-stone-200 shadow-xl w-full max-w-md overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100 bg-stone-50/70">
          <div className="flex items-center gap-2.5">
            <span
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${iconStyles}`}
            >
              <AlertTriangle className="w-4 h-4" />
            </span>
            <h3
              id="confirm-action-title"
              className="text-base font-bold text-stone-900 font-display"
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close confirmation dialog"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-sm text-stone-700 leading-relaxed">{message}</p>

          <div>
            <label
              htmlFor="confirm-guardrail-input"
              className="block text-xs font-semibold text-stone-600 mb-1.5"
            >
              Type{' '}
              <code className="px-1.5 py-0.5 rounded bg-stone-100 border border-stone-200 text-stone-900 font-mono text-xs">
                confirm
              </code>{' '}
              to proceed
            </label>
            <input
              ref={inputRef}
              id="confirm-guardrail-input"
              type="text"
              value={typedText}
              onChange={(e) => setTypedText(e.target.value)}
              placeholder="confirm"
              autoComplete="off"
              spellCheck={false}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-rose-700/25 focus:border-rose-700"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isConfirmed}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${confirmBtnStyles}`}
            >
              {confirmButtonLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
