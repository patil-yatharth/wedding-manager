import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  FamilyMember,
  getInviteCategory,
  GUEST_CATEGORIES,
  GuestCategory,
  GuestInvite,
  RsvpStatus,
} from '../types/budget';
import { TagInput } from './TagInput';
import { DevanagariField } from './DevanagariField';

interface GuestInviteModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialInvite?: GuestInvite | null;
  defaultCategory?: GuestCategory;
  members: FamilyMember[];
  activeMemberId: string;
  availableTags: string[];
  onCreateTag: (tag: string) => void;
  onClose: () => void;
  onSave: (data: {
    title: string;
    titleDevanagari: string;
    category: GuestCategory;
    rsvp: RsvpStatus;
    ownerId: string;
    city: string;
    phone: string;
    notes: string;
    tags: string[];
  }) => void;
}

export const GuestInviteModal: React.FC<GuestInviteModalProps> = ({
  isOpen,
  mode,
  initialInvite,
  defaultCategory = 'others',
  members,
  activeMemberId,
  availableTags,
  onCreateTag,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [titleDevanagari, setTitleDevanagari] = useState('');
  const [category, setCategory] = useState<GuestCategory>(defaultCategory);
  const [rsvp, setRsvp] = useState<RsvpStatus>('invited');
  const [ownerId, setOwnerId] = useState(activeMemberId);
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [tags, setTags] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && initialInvite) {
      setTitle(initialInvite.title);
      setTitleDevanagari(initialInvite.titleDevanagari || '');
      setCategory(getInviteCategory(initialInvite));
      setRsvp(initialInvite.rsvp);
      setOwnerId(initialInvite.ownerId || activeMemberId);
      setCity(initialInvite.city || '');
      setPhone(initialInvite.phone || '');
      setNotes(initialInvite.notes || '');
      setTags(initialInvite.tags || []);
    } else {
      setTitle('');
      setTitleDevanagari('');
      setCategory(defaultCategory);
      setRsvp('invited');
      setOwnerId(activeMemberId);
      setCity('');
      setPhone('');
      setNotes('');
      setTags([]);
    }
  }, [isOpen, mode, initialInvite, activeMemberId, defaultCategory]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      titleDevanagari: titleDevanagari.trim(),
      category,
      rsvp,
      ownerId,
      city: city.trim(),
      phone: phone.trim(),
      notes: notes.trim(),
      tags,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/45 backdrop-blur-xs sm:p-4">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl border border-stone-200 shadow-xl w-full max-w-lg max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-stone-100 bg-stone-50/70 shrink-0">
          <h3 className="text-lg font-bold text-stone-900 font-display">
            {mode === 'edit'
              ? `Edit Invite "${initialInvite?.title}"`
              : 'Add New Invite / Family'}
          </h3>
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
              Invite / Family Name *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Verma Ji & Family, Office Colleagues"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-700/25 focus:border-rose-700"
            />
          </div>

          <DevanagariField
            isOpen={isOpen}
            sourceText={title}
            value={titleDevanagari}
            onChange={setTitleDevanagari}
          />

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
              Category
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {GUEST_CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`px-3 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-rose-800 text-white border-rose-800 shadow-xs'
                        : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                RSVP Status
              </label>
              <select
                value={rsvp}
                onChange={(e) => setRsvp(e.target.value as RsvpStatus)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-base sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-rose-700/25 focus:border-rose-700"
              >
                <option value="pending">Not Invited Yet</option>
                <option value="invited">Invited (Awaiting RSVP)</option>
                <option value="confirmed">Confirmed</option>
                <option value="declined">Declined</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                Invited / Managed By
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                City / Location (Optional)
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g., Delhi, Mumbai"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-700/25 focus:border-rose-700"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                Phone / Contact (Optional)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g., +91 98..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-700/25 focus:border-rose-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
              Custom Tags
            </label>
            <TagInput
              selectedTags={tags}
              availableTags={availableTags}
              onChange={setTags}
              onCreateTag={onCreateTag}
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
              placeholder="Card sent, room allocation, dietary preference..."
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
              {mode === 'edit' ? 'Save Invite' : 'Create Invite'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
