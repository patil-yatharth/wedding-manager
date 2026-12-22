import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  BudgetEntry,
  CurrencyCode,
  EntryStatus,
  FamilyMember,
} from '../types/budget';

interface EntryModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  parentTitle?: string;
  initialEntry?: BudgetEntry | null;
  hasChildren?: boolean;
  members: FamilyMember[];
  activeMemberId: string;
  currency: CurrencyCode;
  onClose: () => void;
  onSave: (data: {
    title: string;
    planned: number;
    actual: number;
    status: EntryStatus;
    ownerId: string;
    vendor: string;
    notes: string;
  }) => void;
}

export const EntryModal: React.FC<EntryModalProps> = ({
  isOpen,
  mode,
  parentTitle,
  initialEntry,
  hasChildren = false,
  members,
  activeMemberId,
  currency,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [planned, setPlanned] = useState('0');
  const [actual, setActual] = useState('0');
  const [status, setStatus] = useState<EntryStatus>('planned');
  const [ownerId, setOwnerId] = useState(activeMemberId);
  const [vendor, setVendor] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && initialEntry) {
      setTitle(initialEntry.title);
      setPlanned(String(initialEntry.planned ?? 0));
      setActual(String(initialEntry.actual ?? 0));
      setStatus(initialEntry.status);
      setOwnerId(initialEntry.ownerId || activeMemberId);
      setVendor(initialEntry.vendor || '');
      setNotes(initialEntry.notes || '');
    } else {
      setTitle('');
      setPlanned('0');
      setActual('0');
      setStatus('planned');
      setOwnerId(activeMemberId);
      setVendor('');
      setNotes('');
    }
  }, [isOpen, mode, initialEntry, activeMemberId]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      planned: Math.max(0, Number(planned) || 0),
      actual: Math.max(0, Number(actual) || 0),
      status,
      ownerId,
      vendor: vendor.trim(),
      notes: notes.trim(),
    });
    onClose();
  };

  const heading =
    mode === 'edit'
      ? `Edit "${initialEntry?.title}"`
      : parentTitle
        ? `Add Subsection / Item under "${parentTitle}"`
        : 'Add New Event Group';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/45 backdrop-blur-xs sm:p-4">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl border border-stone-200 shadow-xl w-full max-w-lg max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-stone-100 bg-stone-50/70 shrink-0">
          <h3 className="text-lg font-bold text-stone-900 font-display">{heading}</h3>
          <button
            onClick={onClose}
            className="p-2 sm:p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
              Entry Name *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                parentTitle
                  ? 'e.g., Mandap Flowers, DJ & Lighting'
                  : 'e.g., Marriage Day, Haldi Ceremony'
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-700/25 focus:border-rose-700"
            />
          </div>

          {hasChildren ? (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900">
              This group contains nested sub-entries, so its <strong>Planned</strong> and{' '}
              <strong>Actual</strong> amounts are automatically summed from its children.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Planned Budget ({currency})
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={planned}
                  onChange={(e) => setPlanned(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-base sm:text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-rose-700/25 focus:border-rose-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Practical / Actual ({currency})
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={actual}
                  onChange={(e) => setActual(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-base sm:text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-rose-700/25 focus:border-rose-700"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as EntryStatus)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-base sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-rose-700/25 focus:border-rose-700"
              >
                <option value="planned">Planned</option>
                <option value="booked">Booked / Deposit</option>
                <option value="paid">Paid in Full</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                Managed By (4-Person Team)
              </label>
              <select
                value={ownerId}
                onChange={(e) => setOwnerId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-base sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-rose-700/25 focus:border-rose-700"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
              Vendor / Contact (Optional)
            </label>
            <input
              type="text"
              value={vendor}
              onChange={(e) => setVendor(e.target.value)}
              placeholder="e.g., Royal Spice Caterers"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-700/25 focus:border-rose-700"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
              Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any details, advance paid, or reminders..."
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-700/25 focus:border-rose-700"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 sm:py-2 rounded-xl text-sm font-medium text-stone-600 hover:bg-stone-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 sm:py-2 rounded-xl text-sm font-semibold bg-rose-800 text-white hover:bg-rose-900 shadow-xs cursor-pointer"
            >
              {mode === 'edit' ? 'Save Changes' : 'Add Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
