import React, { useMemo, useState } from 'react';
import { Plus, Sparkles, Tag, X } from 'lucide-react';

interface TagInputProps {
  selectedTags: string[];
  availableTags: string[];
  onChange: (nextTags: string[]) => void;
  onCreateTag?: (newTag: string) => void;
  placeholder?: string;
}

export const TagInput: React.FC<TagInputProps> = ({
  selectedTags,
  availableTags,
  onChange,
  onCreateTag,
  placeholder = 'Type a custom tag (e.g. VIP, Outstation)...',
}) => {
  const [query, setQuery] = useState('');

  const addTag = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    // Preserve existing casing if tag already exists case-insensitively
    const existingMatch = availableTags.find(
      (t) => t.toLowerCase() === trimmed.toLowerCase()
    );
    const finalTag = existingMatch || trimmed;

    if (!selectedTags.some((t) => t.toLowerCase() === finalTag.toLowerCase())) {
      onChange([...selectedTags, finalTag]);
    }
    if (!existingMatch && onCreateTag) {
      onCreateTag(finalTag);
    }
    setQuery('');
  };

  const removeTag = (tagToRemove: string) => {
    onChange(selectedTags.filter((t) => t !== tagToRemove));
  };

  const recommendedTags = useMemo(() => {
    const q = query.trim().toLowerCase();
    return availableTags.filter((t) => {
      const alreadySelected = selectedTags.some(
        (s) => s.toLowerCase() === t.toLowerCase()
      );
      if (alreadySelected) return false;
      if (!q) return true;
      return t.toLowerCase().includes(q);
    });
  }, [availableTags, selectedTags, query]);

  const exactExists = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return availableTags.some((t) => t.toLowerCase() === q);
  }, [availableTags, query]);

  return (
    <div className="space-y-2.5">
      {/* Selected Tags */}
      {selectedTags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedTags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-900 border border-rose-200/80"
            >
              <Tag className="w-3 h-3" />
              {tag}
              <button
                type="button"
                onClick={() => removeTag(tag)}
                className="ml-0.5 p-0.5 rounded-full hover:bg-rose-200/80 cursor-pointer"
                title={`Remove ${tag}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Input + Add Button */}
      <div className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addTag(query);
            }
          }}
          placeholder={placeholder}
          className="flex-1 px-3.5 py-2 rounded-xl border border-stone-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-700/25 focus:border-rose-700"
        />
        <button
          type="button"
          onClick={() => addTag(query)}
          disabled={!query.trim()}
          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-semibold bg-stone-900 text-white hover:bg-stone-800 disabled:opacity-40 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Tag
        </button>
      </div>

      {/* Recommended / Previously Used Tags */}
      {(recommendedTags.length > 0 || !exactExists) && (
        <div className="rounded-xl bg-stone-50 border border-stone-200/80 p-2.5 space-y-1.5">
          <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
            <Sparkles className="w-3 h-3 text-amber-600" />
            <span>
              {query.trim()
                ? 'Matching Recommended Tags'
                : 'Recommended Tags (tap to reuse)'}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {!exactExists && query.trim() && (
              <button
                type="button"
                onClick={() => addTag(query)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 hover:bg-amber-200 border border-amber-200 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                Create &quot;{query.trim()}&quot;
              </button>
            )}
            {recommendedTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => addTag(tag)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-white text-stone-700 hover:bg-rose-50 hover:text-rose-800 hover:border-rose-200 border border-stone-200 cursor-pointer transition-colors"
              >
                <Plus className="w-3 h-3 text-stone-400" />
                {tag}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
