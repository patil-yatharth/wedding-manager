import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Filter } from 'lucide-react';
import { ComputedEntry, CurrencyCode } from '../types/budget';
import { sumWorkspace } from '../utils/budgetTree';
import { formatCurrency } from '../utils/formatters';

interface ComparisonViewProps {
  computedEntries: ComputedEntry[];
  currency: CurrencyCode;
  expandedIds: Set<string>;
  onToggleExpand: (id: string) => void;
  onQuickUpdateAmount: (
    id: string,
    field: 'planned' | 'actual',
    value: number
  ) => void;
}

type VarianceFilter = 'all' | 'over' | 'under';

export const ComparisonView: React.FC<ComparisonViewProps> = ({
  computedEntries,
  currency,
  expandedIds,
  onToggleExpand,
  onQuickUpdateAmount,
}) => {
  const [varianceFilter, setVarianceFilter] = useState<VarianceFilter>('all');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('all');
  const [editingCell, setEditingCell] = useState<{
    id: string;
    field: 'planned' | 'actual';
    value: string;
  } | null>(null);

  const totals = useMemo(() => sumWorkspace(computedEntries), [computedEntries]);

  const visibleGroups = useMemo(() => {
    return computedEntries.filter((g) => {
      if (selectedGroupId !== 'all' && g.id !== selectedGroupId) return false;
      if (varianceFilter === 'over') return g.delta < 0;
      if (varianceFilter === 'under') return g.delta >= 0;
      return true;
    });
  }, [computedEntries, selectedGroupId, varianceFilter]);

  const commitEdit = () => {
    if (!editingCell) return;
    const numeric = Math.max(0, Number(editingCell.value) || 0);
    onQuickUpdateAmount(editingCell.id, editingCell.field, numeric);
    setEditingCell(null);
  };

  const renderRows = (entry: ComputedEntry, depth: number): React.ReactNode => {
    const isExpanded = expandedIds.has(entry.id);
    const isOver = entry.delta < 0;
    const shareOfPlan =
      totals.planned > 0
        ? Math.round((entry.computedPlanned / totals.planned) * 100)
        : 0;

    const isEditingPlanned =
      editingCell?.id === entry.id && editingCell.field === 'planned';
    const isEditingActual =
      editingCell?.id === entry.id && editingCell.field === 'actual';

    return (
      <React.Fragment key={entry.id}>
        <tr
          className={`border-b border-stone-100 transition-colors ${
            depth === 0
              ? 'bg-stone-50/70 font-semibold'
              : 'bg-white hover:bg-stone-50/50'
          }`}
        >
          {/* Entry Name */}
          <td
            className="py-3 pr-3 text-sm text-stone-900"
            style={{ paddingLeft: `${0.75 + depth * 1.25}rem` }}
          >
            <div className="flex items-center gap-1.5">
              {entry.hasChildren ? (
                <button
                  onClick={() => onToggleExpand(entry.id)}
                  className="p-0.5 rounded hover:bg-stone-200/70 text-stone-500 cursor-pointer"
                >
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </button>
              ) : (
                <span className="w-5 text-center text-stone-300">•</span>
              )}
              <span className={depth === 0 ? 'font-bold' : ''}>{entry.title}</span>
            </div>
          </td>

          {/* Planned Segment */}
          <td className="py-3 px-3 text-right text-sm tabular-nums bg-amber-50/25 border-l border-amber-100/70">
            {!entry.hasChildren && isEditingPlanned ? (
              <input
                type="number"
                inputMode="decimal"
                min="0"
                autoFocus
                value={editingCell.value}
                onChange={(e) =>
                  setEditingCell({ ...editingCell, value: e.target.value })
                }
                onBlur={commitEdit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitEdit();
                  if (e.key === 'Escape') setEditingCell(null);
                }}
                className="w-28 px-2 py-1 text-right rounded border border-amber-400 bg-white text-base sm:text-sm focus:outline-none"
              />
            ) : (
              <button
                type="button"
                disabled={entry.hasChildren}
                onClick={() =>
                  !entry.hasChildren &&
                  setEditingCell({
                    id: entry.id,
                    field: 'planned',
                    value: String(entry.computedPlanned),
                  })
                }
                className={`text-right ${
                  entry.hasChildren
                    ? 'cursor-default font-semibold text-stone-800'
                    : 'cursor-pointer hover:underline decoration-amber-400 text-stone-800'
                }`}
                title={entry.hasChildren ? 'Auto-summed from sub-entries' : 'Click to edit planned amount'}
              >
                {formatCurrency(entry.computedPlanned, currency)}
              </button>
            )}
          </td>
          <td className="py-3 px-3 text-right text-xs text-stone-500 tabular-nums bg-amber-50/25 hidden sm:table-cell">
            {shareOfPlan}%
          </td>

          {/* Practical / Actual Segment */}
          <td className="py-3 px-3 text-right text-sm tabular-nums bg-rose-50/20 border-l border-rose-100/70">
            {!entry.hasChildren && isEditingActual ? (
              <input
                type="number"
                inputMode="decimal"
                min="0"
                autoFocus
                value={editingCell.value}
                onChange={(e) =>
                  setEditingCell({ ...editingCell, value: e.target.value })
                }
                onBlur={commitEdit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitEdit();
                  if (e.key === 'Escape') setEditingCell(null);
                }}
                className="w-28 px-2 py-1 text-right rounded border border-rose-400 bg-white text-base sm:text-sm focus:outline-none"
              />
            ) : (
              <button
                type="button"
                disabled={entry.hasChildren}
                onClick={() =>
                  !entry.hasChildren &&
                  setEditingCell({
                    id: entry.id,
                    field: 'actual',
                    value: String(entry.computedActual),
                  })
                }
                className={`text-right ${
                  entry.hasChildren
                    ? 'cursor-default font-bold text-stone-900'
                    : 'cursor-pointer hover:underline decoration-rose-400 font-medium text-stone-900'
                }`}
                title={entry.hasChildren ? 'Auto-summed from sub-entries' : 'Click to edit actual amount'}
              >
                {formatCurrency(entry.computedActual, currency)}
              </button>
            )}
          </td>
          <td className="py-3 px-3 text-right text-xs tabular-nums bg-rose-50/20 hidden sm:table-cell">
            <span
              className={`font-semibold ${
                entry.percentUsed > 100 ? 'text-rose-600' : 'text-stone-600'
              }`}
            >
              {entry.percentUsed}%
            </span>
          </td>

          {/* Delta Segment */}
          <td className="py-3 px-3 text-right text-sm font-bold tabular-nums border-l border-stone-200/70">
            <span className={isOver ? 'text-rose-600' : 'text-emerald-600'}>
              {isOver ? '-' : '+'}
              {formatCurrency(Math.abs(entry.delta), currency)}
            </span>
          </td>
          <td className="py-3 px-3 text-center hidden md:table-cell">
            <span
              className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                isOver
                  ? 'bg-rose-100 text-rose-700'
                  : entry.computedActual === 0
                    ? 'bg-stone-100 text-stone-500'
                    : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {isOver
                ? 'Over'
                : entry.computedActual === 0
                  ? 'Pending'
                  : 'Under / OK'}
            </span>
          </td>
        </tr>

        {entry.hasChildren &&
          isExpanded &&
          entry.children.map((child) => renderRows(child, depth + 1))}
      </React.Fragment>
    );
  };

  const renderMobileCard = (entry: ComputedEntry, depth: number): React.ReactNode => {
    const isExpanded = expandedIds.has(entry.id);
    const isOver = entry.delta < 0;
    const isEditingPlanned =
      editingCell?.id === entry.id && editingCell.field === 'planned';
    const isEditingActual =
      editingCell?.id === entry.id && editingCell.field === 'actual';

    return (
      <div
        key={`mob-${entry.id}`}
        className={
          depth === 0
            ? 'bg-white rounded-2xl border border-stone-200/90 shadow-2xs overflow-hidden mb-3'
            : 'border-t border-stone-100 bg-white'
        }
      >
        <div
          className={`p-3.5 ${depth === 0 ? 'bg-stone-50/60' : ''}`}
          style={{ paddingLeft: `${0.875 + Math.min(depth, 3) * 0.75}rem` }}
        >
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-1.5 min-w-0">
              {entry.hasChildren ? (
                <button
                  onClick={() => onToggleExpand(entry.id)}
                  className="p-1 rounded-lg hover:bg-stone-200/70 text-stone-500 cursor-pointer shrink-0"
                >
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </button>
              ) : (
                <span className="w-4 text-center text-stone-300 shrink-0">•</span>
              )}
              <span
                className={`truncate ${
                  depth === 0 ? 'font-bold text-stone-900 text-sm' : 'font-medium text-stone-800 text-sm'
                }`}
              >
                {entry.title}
              </span>
            </div>
            <span
              className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                isOver
                  ? 'bg-rose-100 text-rose-700'
                  : entry.computedActual === 0
                    ? 'bg-stone-100 text-stone-500'
                    : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {isOver ? 'Over' : entry.computedActual === 0 ? 'Pending' : 'Under'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
            <div className="rounded-xl bg-amber-50/70 border border-amber-100 p-2">
              <div className="text-[10px] uppercase font-semibold text-amber-800">
                Planned
              </div>
              {!entry.hasChildren && isEditingPlanned ? (
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  autoFocus
                  value={editingCell.value}
                  onChange={(e) =>
                    setEditingCell({ ...editingCell, value: e.target.value })
                  }
                  onBlur={commitEdit}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitEdit();
                    if (e.key === 'Escape') setEditingCell(null);
                  }}
                  className="w-full mt-0.5 px-1.5 py-0.5 rounded border border-amber-400 bg-white text-base focus:outline-none"
                />
              ) : (
                <button
                  type="button"
                  disabled={entry.hasChildren}
                  onClick={() =>
                    !entry.hasChildren &&
                    setEditingCell({
                      id: entry.id,
                      field: 'planned',
                      value: String(entry.computedPlanned),
                    })
                  }
                  className="mt-0.5 font-bold text-stone-900 text-left w-full truncate"
                >
                  {formatCurrency(entry.computedPlanned, currency)}
                </button>
              )}
            </div>

            <div className="rounded-xl bg-rose-50/60 border border-rose-100 p-2">
              <div className="text-[10px] uppercase font-semibold text-rose-800">
                Actual
              </div>
              {!entry.hasChildren && isEditingActual ? (
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  autoFocus
                  value={editingCell.value}
                  onChange={(e) =>
                    setEditingCell({ ...editingCell, value: e.target.value })
                  }
                  onBlur={commitEdit}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitEdit();
                    if (e.key === 'Escape') setEditingCell(null);
                  }}
                  className="w-full mt-0.5 px-1.5 py-0.5 rounded border border-rose-400 bg-white text-base focus:outline-none"
                />
              ) : (
                <button
                  type="button"
                  disabled={entry.hasChildren}
                  onClick={() =>
                    !entry.hasChildren &&
                    setEditingCell({
                      id: entry.id,
                      field: 'actual',
                      value: String(entry.computedActual),
                    })
                  }
                  className="mt-0.5 font-bold text-stone-900 text-left w-full truncate"
                >
                  {formatCurrency(entry.computedActual, currency)}
                </button>
              )}
            </div>

            <div className="rounded-xl bg-stone-50 border border-stone-200/70 p-2">
              <div className="text-[10px] uppercase font-semibold text-stone-500">
                Delta
              </div>
              <div
                className={`mt-0.5 font-bold truncate ${
                  isOver ? 'text-rose-600' : 'text-emerald-600'
                }`}
              >
                {isOver ? '-' : '+'}
                {formatCurrency(Math.abs(entry.delta), currency)}
              </div>
            </div>
          </div>
        </div>

        {entry.hasChildren &&
          isExpanded &&
          entry.children.map((child) => renderMobileCard(child, depth + 1))}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-stone-200/80 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 mr-1">
            <Filter className="w-3.5 h-3.5" />
            Segment Filter:
          </span>
          {(
            [
              { id: 'all', label: 'All Groups' },
              { id: 'over', label: 'Over Budget' },
              { id: 'under', label: 'Under / On Budget' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setVarianceFilter(tab.id)}
              className={`px-3 py-2 sm:py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                varianceFilter === tab.id
                  ? 'bg-rose-800 text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200/70'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedGroupId}
            onChange={(e) => setSelectedGroupId(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 sm:py-1.5 rounded-xl border border-stone-200 text-base sm:text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-rose-700/20"
          >
            <option value="all">All Event Groups</option>
            {computedEntries.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mobile Segregated Cards */}
      <div className="md:hidden">
        <div className="mb-2.5 text-xs text-stone-500 px-1">
          Tap any item's <strong>Planned</strong> or <strong>Actual</strong> box to edit.
        </div>
        {visibleGroups.length === 0 ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-sm text-stone-400">
            No groups match the selected filter.
          </div>
        ) : (
          <>
            {visibleGroups.map((g) => renderMobileCard(g, 0))}
            <div className="bg-stone-900 text-white rounded-2xl p-4 tabular-nums">
              <div className="text-xs uppercase tracking-wider text-stone-300 font-semibold mb-2">
                Total Marriage Budget
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <div className="text-stone-400">Planned</div>
                  <div className="font-bold text-sm mt-0.5">
                    {formatCurrency(totals.planned, currency)}
                  </div>
                </div>
                <div>
                  <div className="text-stone-400">Actual</div>
                  <div className="font-bold text-sm mt-0.5">
                    {formatCurrency(totals.actual, currency)}
                  </div>
                </div>
                <div>
                  <div className="text-stone-400">Delta</div>
                  <div
                    className={`font-bold text-sm mt-0.5 ${
                      totals.delta < 0 ? 'text-rose-300' : 'text-emerald-300'
                    }`}
                  >
                    {totals.delta < 0 ? '-' : '+'}
                    {formatCurrency(Math.abs(totals.delta), currency)}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Desktop/Tablet Segregated Comparison Table */}
      <div className="hidden md:block bg-white rounded-2xl border border-stone-200/90 shadow-xs overflow-hidden">
        <div className="px-4 py-2.5 bg-stone-50 border-b border-stone-200/70 text-xs text-stone-500">
          Tip: Click any leaf item's <strong>Planned</strong> or <strong>Actual</strong> amount to edit it inline.
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-stone-200 text-[11px] uppercase tracking-wider font-bold">
                <th className="py-3 px-4 text-stone-600 bg-stone-50">
                  Event Group / Subsection
                </th>
                <th
                  colSpan={2}
                  className="py-3 px-3 text-center text-amber-900 bg-amber-50 border-l border-amber-200/70"
                >
                  Planned Budget Segment
                </th>
                <th
                  colSpan={2}
                  className="py-3 px-3 text-center text-rose-900 bg-rose-50 border-l border-rose-200/70"
                >
                  Practical (Actual) Segment
                </th>
                <th
                  colSpan={2}
                  className="py-3 px-3 text-center text-stone-800 bg-stone-100 border-l border-stone-200"
                >
                  Delta & Status
                </th>
              </tr>
              <tr className="border-b border-stone-200 text-[11px] text-stone-500 font-semibold bg-stone-50/50">
                <th className="py-2 px-4">Item</th>
                <th className="py-2 px-3 text-right bg-amber-50/40 border-l border-amber-100">
                  Planned
                </th>
                <th className="py-2 px-3 text-right bg-amber-50/40 hidden sm:table-cell">
                  % Plan
                </th>
                <th className="py-2 px-3 text-right bg-rose-50/40 border-l border-rose-100">
                  Actual
                </th>
                <th className="py-2 px-3 text-right bg-rose-50/40 hidden sm:table-cell">
                  % Used
                </th>
                <th className="py-2 px-3 text-right border-l border-stone-200">
                  Delta (Plan − Actual)
                </th>
                <th className="py-2 px-3 text-center hidden md:table-cell">
                  Health
                </th>
              </tr>
            </thead>

            <tbody>
              {visibleGroups.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-stone-400">
                    No groups match the selected filter.
                  </td>
                </tr>
              ) : (
                visibleGroups.map((g) => renderRows(g, 0))
              )}
            </tbody>

            <tfoot>
              <tr className="bg-stone-900 text-white font-bold text-sm tabular-nums">
                <td className="py-3.5 px-4">Total Marriage Budget</td>
                <td className="py-3.5 px-3 text-right border-l border-stone-700">
                  {formatCurrency(totals.planned, currency)}
                </td>
                <td className="py-3.5 px-3 text-right text-stone-300 hidden sm:table-cell">
                  100%
                </td>
                <td className="py-3.5 px-3 text-right border-l border-stone-700">
                  {formatCurrency(totals.actual, currency)}
                </td>
                <td className="py-3.5 px-3 text-right text-stone-300 hidden sm:table-cell">
                  {totals.percentUsed}%
                </td>
                <td
                  className={`py-3.5 px-3 text-right border-l border-stone-700 ${
                    totals.delta < 0 ? 'text-rose-300' : 'text-emerald-300'
                  }`}
                >
                  {totals.delta < 0 ? '-' : '+'}
                  {formatCurrency(Math.abs(totals.delta), currency)}
                </td>
                <td className="py-3.5 px-3 text-center text-xs hidden md:table-cell">
                  {totals.delta < 0 ? 'Over Budget' : 'On Track'}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
