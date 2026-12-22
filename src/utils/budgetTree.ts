import { BudgetEntry, ComputedEntry, FamilyMember } from '../types/budget';

export function computeEntry(entry: BudgetEntry): ComputedEntry {
  const computedChildren = entry.children.map(computeEntry);
  const hasChildren = computedChildren.length > 0;

  const computedPlanned = hasChildren
    ? computedChildren.reduce((sum, c) => sum + c.computedPlanned, 0)
    : Number(entry.planned) || 0;

  const computedActual = hasChildren
    ? computedChildren.reduce((sum, c) => sum + c.computedActual, 0)
    : Number(entry.actual) || 0;

  const delta = computedPlanned - computedActual;
  const percentUsed =
    computedPlanned > 0
      ? Math.round((computedActual / computedPlanned) * 100)
      : computedActual > 0
        ? 100
        : 0;

  const leafCount = hasChildren
    ? computedChildren.reduce((sum, c) => sum + c.leafCount, 0)
    : 1;

  return {
    ...entry,
    computedPlanned,
    computedActual,
    delta,
    percentUsed,
    hasChildren,
    leafCount,
    children: computedChildren,
  };
}

export function computeTree(entries: BudgetEntry[]): ComputedEntry[] {
  return entries.map(computeEntry);
}

export interface WorkspaceTotals {
  planned: number;
  actual: number;
  delta: number;
  percentUsed: number;
  totalLeaves: number;
  paidLeaves: number;
  overBudgetGroups: number;
}

export function sumWorkspace(computed: ComputedEntry[]): WorkspaceTotals {
  const planned = computed.reduce((s, e) => s + e.computedPlanned, 0);
  const actual = computed.reduce((s, e) => s + e.computedActual, 0);
  const delta = planned - actual;
  const percentUsed = planned > 0 ? Math.round((actual / planned) * 100) : 0;

  const leaves = flattenLeaves(computed);
  const totalLeaves = leaves.length;
  const paidLeaves = leaves.filter((l) => l.entry.status === 'paid').length;
  const overBudgetGroups = computed.filter((g) => g.delta < 0).length;

  return {
    planned,
    actual,
    delta,
    percentUsed,
    totalLeaves,
    paidLeaves,
    overBudgetGroups,
  };
}

export interface FlattenedLeaf {
  entry: ComputedEntry;
  groupTitle: string;
  path: string[];
}

export function flattenLeaves(
  entries: ComputedEntry[],
  path: string[] = []
): FlattenedLeaf[] {
  const result: FlattenedLeaf[] = [];
  for (const entry of entries) {
    const nextPath = [...path, entry.title];
    if (entry.hasChildren) {
      result.push(...flattenLeaves(entry.children, nextPath));
    } else {
      result.push({
        entry,
        groupTitle: nextPath[0] ?? entry.title,
        path: nextPath,
      });
    }
  }
  return result;
}

export function addEntryToTree(
  entries: BudgetEntry[],
  parentId: string | null,
  newEntry: BudgetEntry
): BudgetEntry[] {
  if (parentId === null) {
    return [...entries, newEntry];
  }
  return entries.map((entry) => {
    if (entry.id === parentId) {
      return {
        ...entry,
        children: [...entry.children, newEntry],
      };
    }
    if (entry.children.length > 0) {
      return {
        ...entry,
        children: addEntryToTree(entry.children, parentId, newEntry),
      };
    }
    return entry;
  });
}

export function updateEntryInTree(
  entries: BudgetEntry[],
  id: string,
  patch: Partial<Omit<BudgetEntry, 'id' | 'children'>>
): BudgetEntry[] {
  return entries.map((entry) => {
    if (entry.id === id) {
      return { ...entry, ...patch };
    }
    if (entry.children.length > 0) {
      return {
        ...entry,
        children: updateEntryInTree(entry.children, id, patch),
      };
    }
    return entry;
  });
}

export function deleteEntryFromTree(
  entries: BudgetEntry[],
  id: string
): BudgetEntry[] {
  return entries
    .filter((entry) => entry.id !== id)
    .map((entry) => ({
      ...entry,
      children:
        entry.children.length > 0
          ? deleteEntryFromTree(entry.children, id)
          : [],
    }));
}

export function findEntryById(
  entries: ComputedEntry[],
  id: string
): ComputedEntry | null {
  for (const entry of entries) {
    if (entry.id === id) return entry;
    const found = findEntryById(entry.children, id);
    if (found) return found;
  }
  return null;
}

export interface MemberStat {
  member: FamilyMember;
  planned: number;
  actual: number;
  delta: number;
  itemCount: number;
}

export function computeMemberStats(
  computed: ComputedEntry[],
  members: FamilyMember[]
): MemberStat[] {
  const leaves = flattenLeaves(computed);
  return members.map((member) => {
    const owned = leaves.filter((l) => l.entry.ownerId === member.id);
    const planned = owned.reduce((s, l) => s + l.entry.computedPlanned, 0);
    const actual = owned.reduce((s, l) => s + l.entry.computedActual, 0);
    return {
      member,
      planned,
      actual,
      delta: planned - actual,
      itemCount: owned.length,
    };
  });
}
