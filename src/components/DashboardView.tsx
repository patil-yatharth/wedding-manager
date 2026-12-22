import React, { useMemo } from 'react';
import {
  TrendingDown,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  Wallet,
  Calendar,
  ArrowRight,
  Users,
  Sparkles,
} from 'lucide-react';
import {
  ActivityItem,
  ComputedEntry,
  CurrencyCode,
  FamilyMember,
} from '../types/budget';
import {
  computeMemberStats,
  flattenLeaves,
  sumWorkspace,
} from '../utils/budgetTree';
import {
  formatCompactCurrency,
  formatCurrency,
  formatRelativeTime,
} from '../utils/formatters';

interface DashboardViewProps {
  computedEntries: ComputedEntry[];
  members: FamilyMember[];
  currency: CurrencyCode;
  weddingDate: string;
  activityLog: ActivityItem[];
  onNavigateToLedger: (groupId?: string) => void;
  onNavigateToComparison: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  computedEntries,
  members,
  currency,
  weddingDate,
  activityLog,
  onNavigateToLedger,
  onNavigateToComparison,
}) => {
  const totals = useMemo(() => sumWorkspace(computedEntries), [computedEntries]);
  const memberStats = useMemo(
    () => computeMemberStats(computedEntries, members),
    [computedEntries, members]
  );

  const leaves = useMemo(() => flattenLeaves(computedEntries), [computedEntries]);

  const overBudgetItems = useMemo(
    () =>
      leaves
        .filter((l) => l.entry.delta < 0)
        .sort((a, b) => a.entry.delta - b.entry.delta)
        .slice(0, 5),
    [leaves]
  );

  const underBudgetItems = useMemo(
    () =>
      leaves
        .filter((l) => l.entry.delta > 0 && l.entry.computedActual > 0)
        .sort((a, b) => b.entry.delta - a.entry.delta)
        .slice(0, 5),
    [leaves]
  );

  const maxGroupValue = useMemo(() => {
    let max = 1;
    for (const g of computedEntries) {
      max = Math.max(max, g.computedPlanned, g.computedActual);
    }
    return max;
  }, [computedEntries]);

  const daysRemaining = useMemo(() => {
    if (!weddingDate) return null;
    const diff = new Date(weddingDate).getTime() - Date.now();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }, [weddingDate]);

  const isOverallOver = totals.delta < 0;

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Planned Budget */}
        <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold uppercase tracking-wider">
            <span>Planned Budget</span>
            <span className="p-2 rounded-xl bg-amber-50 text-amber-700">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-bold text-stone-900 tabular-nums">
            {formatCurrency(totals.planned, currency)}
          </div>
          <p className="mt-1.5 text-xs text-stone-500">
            Across <span className="font-semibold text-stone-700">{computedEntries.length}</span> groups &{' '}
            <span className="font-semibold text-stone-700">{totals.totalLeaves}</span> line items
          </p>
        </div>

        {/* Practical / Actual Spent */}
        <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold uppercase tracking-wider">
            <span>Practical (Actual)</span>
            <span className="p-2 rounded-xl bg-rose-50 text-rose-700">
              <Sparkles className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-bold text-stone-900 tabular-nums">
            {formatCurrency(totals.actual, currency)}
          </div>
          <div className="mt-2.5">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-stone-500">Budget utilized</span>
              <span className="font-semibold text-stone-800 tabular-nums">
                {totals.percentUsed}%
              </span>
            </div>
            <div className="h-2 w-full bg-stone-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  totals.percentUsed > 100
                    ? 'bg-rose-600'
                    : totals.percentUsed > 85
                      ? 'bg-amber-500'
                      : 'bg-emerald-600'
                }`}
                style={{ width: `${Math.min(totals.percentUsed, 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Net Delta */}
        <div
          className={`rounded-2xl border p-5 shadow-xs ${
            isOverallOver
              ? 'bg-rose-50/70 border-rose-200'
              : 'bg-emerald-50/70 border-emerald-200'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider">
            <span className={isOverallOver ? 'text-rose-800' : 'text-emerald-800'}>
              Net Delta (Plan − Actual)
            </span>
            <span
              className={`p-2 rounded-xl ${
                isOverallOver
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {isOverallOver ? (
                <TrendingUp className="w-4 h-4" />
              ) : (
                <TrendingDown className="w-4 h-4" />
              )}
            </span>
          </div>
          <div
            className={`mt-3 text-2xl sm:text-3xl font-bold tabular-nums ${
              isOverallOver ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {isOverallOver ? '-' : '+'}
            {formatCurrency(Math.abs(totals.delta), currency)}
          </div>
          <p
            className={`mt-1.5 text-xs font-medium ${
              isOverallOver ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {isOverallOver
              ? `Over planned budget by ${Math.abs(100 - totals.percentUsed)}%`
              : `Remaining / under budget (${totals.overBudgetGroups} groups over)`}
          </p>
        </div>

        {/* Completion & Timeline */}
        <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold uppercase tracking-wider">
            <span>Settlements & Date</span>
            <span className="p-2 rounded-xl bg-indigo-50 text-indigo-700">
              <Calendar className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-bold text-stone-900 tabular-nums">
            {totals.paidLeaves}{' '}
            <span className="text-base font-medium text-stone-400">
              / {totals.totalLeaves} paid
            </span>
          </div>
          <p className="mt-1.5 text-xs text-stone-500">
            {daysRemaining === null ? (
              'Set wedding date in Team & Sync'
            ) : daysRemaining > 0 ? (
              <span className="font-semibold text-indigo-700">
                {daysRemaining} days until the wedding
              </span>
            ) : daysRemaining === 0 ? (
              <span className="font-semibold text-rose-700">Wedding day is today!</span>
            ) : (
              <span>Celebrated {Math.abs(daysRemaining)} days ago</span>
            )}
          </p>
        </div>
      </div>

      {/* Group-by-Group Planned vs Practical Chart */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
          <div>
            <h2 className="text-xl font-bold text-stone-900">
              Planned vs. Practical by Event Group
            </h2>
            <p className="text-sm text-stone-500 mt-0.5">
              Nested subsections automatically roll up into their parent group. Click any group to inspect or add subsections.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <span className="flex items-center gap-1.5 text-stone-600">
              <span className="w-3 h-3 rounded-sm bg-amber-300 inline-block" />
              Planned
            </span>
            <span className="flex items-center gap-1.5 text-stone-600">
              <span className="w-3 h-3 rounded-sm bg-rose-700 inline-block" />
              Actual (Under/On)
            </span>
            <span className="flex items-center gap-1.5 text-stone-600">
              <span className="w-3 h-3 rounded-sm bg-rose-500 inline-block ring-2 ring-rose-200" />
              Actual (Over)
            </span>
          </div>
        </div>

        {computedEntries.length === 0 ? (
          <div className="text-center py-10 text-stone-400 text-sm">
            No budget groups yet. Switch to the Nested Budget tab to add your first group (e.g. Marriage Day).
          </div>
        ) : (
          <div className="space-y-5">
            {computedEntries.map((group) => {
              const plannedPct = Math.round((group.computedPlanned / maxGroupValue) * 100);
              const actualPct = Math.round((group.computedActual / maxGroupValue) * 100);
              const isOver = group.delta < 0;

              return (
                <div
                  key={group.id}
                  onClick={() => onNavigateToLedger(group.id)}
                  className="group cursor-pointer rounded-xl p-3 -mx-3 hover:bg-stone-50/90 transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-stone-900 group-hover:text-rose-800 transition-colors">
                        {group.title}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-stone-100 text-stone-600">
                        {group.leafCount} {group.leafCount === 1 ? 'item' : 'items'}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs sm:text-sm tabular-nums">
                      <span className="text-stone-500">
                        Plan:{' '}
                        <strong className="text-stone-800">
                          {formatCompactCurrency(group.computedPlanned, currency)}
                        </strong>
                      </span>
                      <span className="text-stone-500">
                        Actual:{' '}
                        <strong className="text-stone-900">
                          {formatCompactCurrency(group.computedActual, currency)}
                        </strong>
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          isOver
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {isOver ? '-' : '+'}
                        {formatCompactCurrency(Math.abs(group.delta), currency)}
                      </span>
                    </div>
                  </div>

                  {/* Dual Bars */}
                  <div className="space-y-1.5">
                    <div className="h-2.5 w-full bg-stone-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-300 rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(plannedPct, 1)}%` }}
                      />
                    </div>
                    <div className="h-2.5 w-full bg-stone-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isOver ? 'bg-rose-500' : 'bg-rose-800'
                        }`}
                        style={{ width: `${Math.max(actualPct, group.computedActual > 0 ? 1 : 0)}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-stone-100 flex justify-end">
          <button
            onClick={onNavigateToComparison}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-800 hover:text-rose-950 cursor-pointer"
          >
            Open Segregated Planned vs. Actual Table
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom 2-Column Section: Delta Spotlight + 4-Person Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Delta Spotlight */}
        <div className="bg-white rounded-2xl border border-stone-200/80 p-6 shadow-xs space-y-5">
          <div>
            <h2 className="text-lg font-bold text-stone-900">Delta Spotlight</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Biggest variances between planned estimates and practical spending
            </p>
          </div>

          {/* Over Budget */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-700 mb-2.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              Over Budget Items
            </div>
            {overBudgetItems.length === 0 ? (
              <p className="text-xs text-stone-400 italic py-2">
                No items are over budget right now. Great job!
              </p>
            ) : (
              <div className="space-y-2">
                {overBudgetItems.map(({ entry, groupTitle }) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between text-sm bg-rose-50/60 border border-rose-100 rounded-xl px-3.5 py-2.5"
                  >
                    <div className="min-w-0 pr-3">
                      <div className="font-medium text-stone-900 truncate">{entry.title}</div>
                      <div className="text-xs text-stone-500 truncate">{groupTitle}</div>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <div className="font-bold text-rose-700">
                        -{formatCurrency(Math.abs(entry.delta), currency)}
                      </div>
                      <div className="text-[11px] text-stone-500">
                        {formatCompactCurrency(entry.computedActual, currency)} /{' '}
                        {formatCompactCurrency(entry.computedPlanned, currency)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Under Budget */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700 mb-2.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Top Savings / Under Budget
            </div>
            {underBudgetItems.length === 0 ? (
              <p className="text-xs text-stone-400 italic py-2">
                No savings recorded yet.
              </p>
            ) : (
              <div className="space-y-2">
                {underBudgetItems.map(({ entry, groupTitle }) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between text-sm bg-emerald-50/60 border border-emerald-100 rounded-xl px-3.5 py-2.5"
                  >
                    <div className="min-w-0 pr-3">
                      <div className="font-medium text-stone-900 truncate">{entry.title}</div>
                      <div className="text-xs text-stone-500 truncate">{groupTitle}</div>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <div className="font-bold text-emerald-700">
                        +{formatCurrency(entry.delta, currency)}
                      </div>
                      <div className="text-[11px] text-stone-500">
                        {formatCompactCurrency(entry.computedActual, currency)} /{' '}
                        {formatCompactCurrency(entry.computedPlanned, currency)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 4-Person Family Breakdown & Activity */}
        <div className="bg-white rounded-2xl border border-stone-200/80 p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-rose-700" />
                4-Person Family Breakdown
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Track who is managing which expenses and their practical spend
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {memberStats.map(({ member, planned, actual, delta, itemCount }) => (
              <div
                key={member.id}
                className="rounded-xl border border-stone-200/80 p-3.5 bg-stone-50/50"
              >
                <div className="flex items-center gap-2.5 mb-2">
                  <span
                    className="w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0"
                    style={{ backgroundColor: member.color }}
                  >
                    {member.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-stone-900 truncate">
                      {member.name}
                    </div>
                    <div className="text-[11px] text-stone-500">
                      {member.role} • {itemCount} {itemCount === 1 ? 'item' : 'items'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs tabular-nums pt-2 border-t border-stone-200/60">
                  <div>
                    <span className="text-stone-400">Plan:</span>{' '}
                    <span className="font-semibold text-stone-700">
                      {formatCompactCurrency(planned, currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-stone-400">Actual:</span>{' '}
                    <span className="font-semibold text-stone-900">
                      {formatCompactCurrency(actual, currency)}
                    </span>
                  </div>
                  <span
                    className={`font-semibold ${
                      delta < 0 ? 'text-rose-600' : 'text-emerald-600'
                    }`}
                  >
                    {delta < 0 ? '-' : '+'}
                    {formatCompactCurrency(Math.abs(delta), currency)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Recent Activity */}
          <div className="pt-2 border-t border-stone-100">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2.5">
              Recent Family Updates
            </h3>
            {activityLog.length === 0 ? (
              <p className="text-xs text-stone-400 italic">No recent updates logged.</p>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {activityLog.slice(0, 6).map((act) => (
                  <div
                    key={act.id}
                    className="flex items-center justify-between text-xs text-stone-600 py-1"
                  >
                    <span className="truncate pr-2">
                      <strong className="text-stone-900">{act.memberName}</strong>{' '}
                      {act.action}{' '}
                      <span className="font-medium text-rose-800">{act.targetTitle}</span>
                    </span>
                    <span className="text-stone-400 shrink-0">
                      {formatRelativeTime(act.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
