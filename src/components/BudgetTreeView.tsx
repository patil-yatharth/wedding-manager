import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FileSpreadsheet,
  FolderPlus,
  Layers,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  ComputedEntry,
  CurrencyCode,
  EntryStatus,
  FamilyMember,
} from '../types/budget';
import { formatCurrency } from '../utils/formatters';

interface BudgetTreeViewProps {
  computedEntries: ComputedEntry[];
  members: FamilyMember[];
  currency: CurrencyCode;
  expandedIds: Set<string>;
  onToggleExpand: (id: string) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onAddGroup: () => void;
  onAddChild: (parent: ComputedEntry) => void;
  onEditEntry: (entry: ComputedEntry) => void;
  onDeleteEntry: (entry: ComputedEntry) => void;
  onExportExcel: () => void;
}

const STATUS_BADGE: Record<EntryStatus, { label: string; cls: string }> = {
  planned: { label: 'Planned', cls: 'bg-stone-100 text-stone-600' },
  booked: { label: 'Booked', cls: 'bg-amber-100 text-amber-800' },
  paid: { label: 'Paid', cls: 'bg-emerald-100 text-emerald-800' },
};

function matchesSearch(entry: ComputedEntry, query: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  if (
    entry.title.toLowerCase().includes(q) ||
    (entry.vendor && entry.vendor.toLowerCase().includes(q)) ||
    (entry.notes && entry.notes.toLowerCase().includes(q))
  ) {
    return true;
  }
  return entry.children.some((c) => matchesSearch(c, q));
}

export const BudgetTreeView: React.FC<BudgetTreeViewProps> = ({
  computedEntries,
  members,
  currency,
  expandedIds,
  onToggleExpand,
  onExpandAll,
  onCollapseAll,
  onAddGroup,
  onAddChild,
  onEditEntry,
  onDeleteEntry,
  onExportExcel,
}) => {
  const [search, setSearch] = useState('');

  const memberMap = useMemo(() => {
    const map = new Map<string, FamilyMember>();
    members.forEach((m) => map.set(m.id, m));
    return map;
  }, [members]);

  const filteredRoots = useMemo(
    () => computedEntries.filter((e) => matchesSearch(e, search)),
    [computedEntries, search]
  );

  const renderNode = (entry: ComputedEntry, depth: number): React.ReactNode => {
    if (search && !matchesSearch(entry, search)) return null;

    const isExpanded = search ? true : expandedIds.has(entry.id);
    const owner = memberMap.get(entry.ownerId);
    const isOver = entry.delta < 0;
    const statusInfo = STATUS_BADGE[entry.status] || STATUS_BADGE.planned;

    return (
      <div key={entry.id} className={depth === 0 ? 'mb-3' : ''}>
        <div
          className={`flex flex-col md:flex-row md:items-center justify-between gap-3 px-4 py-3 transition-colors ${
            depth === 0
              ? 'bg-white rounded-t-2xl border border-stone-200/90 shadow-2xs ' +
                (!entry.hasChildren || !isExpanded ? 'rounded-b-2xl' : 'border-b-stone-100')
              : 'bg-white/95 border-x border-b border-stone-200/80 hover:bg-stone-50/70'
          }`}
          style={{
            paddingLeft: depth === 0 ? '1rem' : `${1 + Math.min(depth, 3) * 0.9}rem`,
          }}
        >
          {/* Left: Expand + Title + Meta */}
          <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
            {entry.hasChildren ? (
              <button
                onClick={() => onToggleExpand(entry.id)}
                className="mt-0.5 sm:mt-0 p-1 rounded-lg hover:bg-stone-100 text-stone-500 cursor-pointer shrink-0"
                title={isExpanded ? 'Collapse' : 'Expand'}
              >
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
            ) : (
              <span className="w-6 h-6 flex items-center justify-center shrink-0 text-stone-300">
                •
              </span>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`truncate ${
                    depth === 0
                      ? 'font-bold text-stone-900 text-base'
                      : entry.hasChildren
                        ? 'font-semibold text-stone-800 text-sm'
                        : 'font-medium text-stone-800 text-sm'
                  }`}
                >
                  {entry.title}
                </span>

                {entry.hasChildren && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/60">
                    <Layers className="w-3 h-3" />
                    {entry.children.length} {entry.children.length === 1 ? 'sub' : 'subs'}
                  </span>
                )}

                {!entry.hasChildren && (
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${statusInfo.cls}`}
                  >
                    {statusInfo.label}
                  </span>
                )}

                {owner && (
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-600 bg-stone-100 px-2 py-0.5 rounded-full"
                    title={`Managed by ${owner.name}`}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: owner.color }}
                    />
                    {owner.name}
                  </span>
                )}
              </div>

              {(entry.vendor || entry.notes) && (
                <div className="text-xs text-stone-500 mt-0.5 truncate">
                  {entry.vendor && <span className="font-medium">{entry.vendor}</span>}
                  {entry.vendor && entry.notes && ' • '}
                  {entry.notes}
                </div>
              )}
            </div>
          </div>

          {/* Right: Planned | Actual | Delta | Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between md:justify-end gap-3 sm:gap-5 pt-2 md:pt-0 border-t border-stone-100 md:border-t-0">
            <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center sm:gap-6 text-xs sm:text-sm tabular-nums">
              <div className="sm:text-right sm:min-w-[82px]">
                <div className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">
                  Planned
                </div>
                <div className="font-semibold text-stone-800 truncate">
                  {formatCurrency(entry.computedPlanned, currency)}
                </div>
              </div>

              <div className="text-center sm:text-right sm:min-w-[82px]">
                <div className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">
                  Actual
                </div>
                <div className="font-bold text-stone-900 truncate">
                  {formatCurrency(entry.computedActual, currency)}
                </div>
              </div>

              <div className="text-right sm:min-w-[86px]">
                <div className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">
                  Delta
                </div>
                <div
                  className={`font-bold truncate ${
                    isOver ? 'text-rose-600' : 'text-emerald-600'
                  }`}
                >
                  {isOver ? '-' : '+'}
                  {formatCurrency(Math.abs(entry.delta), currency)}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-1.5">
              <button
                onClick={() => onAddChild(entry)}
                className="inline-flex items-center gap-1 px-3 py-2 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-semibold text-rose-800 bg-rose-50 hover:bg-rose-100 cursor-pointer transition-colors"
                title={`Add nested subsection or item inside "${entry.title}"`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Sub-entry</span>
              </button>
              <button
                onClick={() => onEditEntry(entry)}
                className="p-2 sm:p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 cursor-pointer"
                title="Edit entry"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                onClick={() => onDeleteEntry(entry)}
                className="p-2 sm:p-1.5 rounded-lg text-stone-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                title="Delete entry"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Children */}
        {entry.hasChildren && isExpanded && (
          <div className={depth === 0 ? 'rounded-b-2xl overflow-hidden shadow-2xs' : ''}>
            {entry.children.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-stone-200/80 shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events, subsections, vendors..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-stone-200 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-700/20 focus:border-rose-700"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onExpandAll}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 cursor-pointer"
          >
            Expand All
          </button>
          <button
            onClick={onCollapseAll}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 cursor-pointer"
          >
            Collapse All
          </button>
          <button
            onClick={onExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200/70 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export Excel</span>
          </button>
          <button
            onClick={onAddGroup}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-rose-800 text-white hover:bg-rose-900 shadow-xs cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" />
            Add Event Group
          </button>
        </div>
      </div>

      {/* Tree */}
      {filteredRoots.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center">
          <p className="text-stone-500 text-sm mb-4">
            {search
              ? 'No budget entries match your search.'
              : 'No event groups yet. Create your first group like "Marriage Day" or "Mehendi".'}
          </p>
          {!search && (
            <button
              onClick={onAddGroup}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-rose-800 text-white hover:bg-rose-900 cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" />
              Add First Group
            </button>
          )}
        </div>
      ) : (
        <div>{filteredRoots.map((root) => renderNode(root, 0))}</div>
      )}
    </div>
  );
};
