import React, { useEffect, useRef, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { transliterateToDevanagari } from '../utils/transliterate';

interface DevanagariFieldProps {
  /** The English/Latin source name being edited. */
  sourceText: string;
  /** Initial value when the modal opens (avoids re-calling API on open if already saved). */
  isOpen: boolean;
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
}

/**
 * Editable Devanagari name field that automatically calls Google Input Tools
 * whenever the user modifies the English source name (debounced 400ms),
 * and lets the user pick alternate suggestions or edit manually.
 */
export const DevanagariField: React.FC<DevanagariFieldProps> = ({
  sourceText,
  isOpen,
  value,
  onChange,
  label = 'Devanagari Name (देवनागरी)',
  placeholder = 'Auto-filled as you type English name...',
}) => {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Track the sourceText value present when the modal opened so opening an
  // existing invite/member doesn't unnecessarily hit the API if a Devanagari
  // value is already saved.
  const openedSourceRef = useRef<string>('');
  const wasOpenRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  const runConvert = async (text: string) => {
    abortRef.current?.abort();
    const trimmed = text.trim();
    if (!trimmed) {
      setSuggestions([]);
      setError(null);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    setError(null);

    try {
      const result = await transliterateToDevanagari(trimmed, controller.signal);
      if (controller.signal.aborted) return;
      if (result) {
        onChange(result.primary);
        setSuggestions(result.suggestions);
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(
        err instanceof Error
          ? 'Could not auto-convert right now. You can type Devanagari manually.'
          : 'Transliteration failed.'
      );
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      abortRef.current?.abort();
      setSuggestions([]);
      setError(null);
      setIsLoading(false);
      return;
    }

    if (!wasOpenRef.current) {
      wasOpenRef.current = true;
      openedSourceRef.current = sourceText.trim();
      setSuggestions([]);
      setError(null);
      // Wait for the user to actually edit the name (unless Devanagari is empty and source exists? No — keep it strictly on name update or manual click!)
      return;
    }

    const trimmed = sourceText.trim();
    if (trimmed === openedSourceRef.current) {
      return;
    }
    openedSourceRef.current = trimmed;

    if (!trimmed) {
      abortRef.current?.abort();
      onChange('');
      setSuggestions([]);
      setError(null);
      setIsLoading(false);
      return;
    }

    const timer = window.setTimeout(() => {
      void runConvert(trimmed);
    }, 400);

    return () => {
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, sourceText]);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
          {label}
        </label>
        <button
          type="button"
          onClick={() => void runConvert(sourceText)}
          disabled={!sourceText.trim() || isLoading}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-800 hover:text-rose-900 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          title="Convert English name to Devanagari"
        >
          {isLoading ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <RefreshCw className="w-3 h-3" />
          )}
          <span>{isLoading ? 'Converting...' : 'Convert'}</span>
        </button>
      </div>

      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-stone-50/50 text-base sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-700/25 focus:border-rose-700"
      />

      {suggestions.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
            Suggestions:
          </span>
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onChange(s)}
              className={`px-2 py-0.5 rounded-full text-xs border transition-colors cursor-pointer ${
                value === s
                  ? 'bg-rose-800 text-white border-rose-800'
                  : 'bg-white text-stone-700 border-stone-200 hover:border-rose-300 hover:bg-rose-50'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {error && <p className="text-[11px] text-amber-700">{error}</p>}
    </div>
  );
};
