import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { GuestMember, RsvpStatus } from '../types/budget';
import { TagInput } from './TagInput';
import { DevanagariField } from './DevanagariField';

interface GuestMemberModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  inviteTitle: string;
  initialMember?: GuestMember | null;
  availableTags: string[];
  onCreateTag: (tag: string) => void;
  onClose: () => void;
  onSave: (data: {
    name: string;
    nameDevanagari: string;
    relation: string;
    rsvp: RsvpStatus;
    tags: string[];
  }) => void;
}

export const GuestMemberModal: React.FC<GuestMemberModalProps> = ({
  isOpen,
  mode,
  inviteTitle,
  initialMember,
  availableTags,
  onCreateTag,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [nameDevanagari, setNameDevanagari] = useState('');
  const [relation, setRelation] = useState('');
  const [rsvp, setRsvp] = useState<RsvpStatus>('confirmed');
  const [tags, setTags] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && initialMember) {
      setName(initialMember.name);
      setNameDevanagari(initialMember.nameDevanagari || '');
      setRelation(initialMember.relation || '');
      setRsvp(initialMember.rsvp);
      setTags(initialMember.tags || []);
    } else {
      setName('');
      setNameDevanagari('');
      setRelation('');
      setRsvp('confirmed');
      setTags([]);
    }
  }, [isOpen, mode, initialMember]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      nameDevanagari: nameDevanagari.trim(),
      relation: relation.trim(),
      rsvp,
      tags,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/45 backdrop-blur-xs sm:p-4">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl border border-stone-200 shadow-xl w-full max-w-lg max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-stone-100 bg-stone-50/70 shrink-0">
          <h3 className="text-lg font-bold text-stone-900 font-display truncate pr-2">
            {mode === 'edit'
              ? `Edit Member in "${inviteTitle}"`
              : `Add Member to "${inviteTitle}"`}
          </h3>
          <button
            onClick={onClose}
            className="p-2 sm:p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
              Guest Name *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Ramesh Verma"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-700/25 focus:border-rose-700"
            />
          </div>

          <DevanagariField
            isOpen={isOpen}
            sourceText={name}
            value={nameDevanagari}
            onChange={setNameDevanagari}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                Relation / Note (Optional)
              </label>
              <input
                type="text"
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                placeholder="e.g., Uncle, Friend, Kid"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-700/25 focus:border-rose-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                Member RSVP
              </label>
              <select
                value={rsvp}
                onChange={(e) => setRsvp(e.target.value as RsvpStatus)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-base sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-rose-700/25 focus:border-rose-700"
              >
                <option value="confirmed">Confirmed</option>
                <option value="invited">Invited</option>
                <option value="pending">Pending</option>
                <option value="declined">Declined</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
              Custom Tags for Member (Optional)
            </label>
            <TagInput
              selectedTags={tags}
              availableTags={availableTags}
              onChange={setTags}
              onCreateTag={onCreateTag}
              placeholder="e.g., Jain Food, Sangeet, Pickup Needed..."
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
              {mode === 'edit' ? 'Save Member' : 'Add Member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
