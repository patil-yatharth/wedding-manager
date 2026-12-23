import * as XLSX from 'xlsx';
import {
  ComputedEntry,
  FamilyMember,
  getGuestCategoryLabel,
  getInviteCategory,
  GuestInvite,
} from '../types/budget';
import { flattenLeaves, sumWorkspace } from './budgetTree';

function buildBudgetSheet(
  computedEntries: ComputedEntry[],
  members: FamilyMember[]
): XLSX.WorkSheet {
  const memberMap = new Map(members.map((m) => [m.id, m.name]));
  const leaves = flattenLeaves(computedEntries);
  const totals = sumWorkspace(computedEntries);

  const rows = leaves.map(({ entry, groupTitle, path }) => ({
    'Event Group': groupTitle,
    'Full Path': path.join(' > '),
    'Line Item': entry.title,
    'Planned Budget': entry.computedPlanned,
    'Practical (Actual)': entry.computedActual,
    'Delta (Plan - Actual)': entry.delta,
    '% Used': `${entry.percentUsed}%`,
    Status: entry.status.toUpperCase(),
    'Managed By': memberMap.get(entry.ownerId) || '',
    Vendor: entry.vendor || '',
    Notes: entry.notes || '',
  }));

  rows.push({
    'Event Group': 'TOTAL',
    'Full Path': '',
    'Line Item': `${totals.totalLeaves} items`,
    'Planned Budget': totals.planned,
    'Practical (Actual)': totals.actual,
    'Delta (Plan - Actual)': totals.delta,
    '% Used': `${totals.percentUsed}%`,
    Status: totals.delta < 0 ? 'OVER BUDGET' : 'ON TRACK',
    'Managed By': '',
    Vendor: '',
    Notes: '',
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 24 },
    { wch: 36 },
    { wch: 30 },
    { wch: 16 },
    { wch: 18 },
    { wch: 20 },
    { wch: 10 },
    { wch: 12 },
    { wch: 14 },
    { wch: 24 },
    { wch: 30 },
  ];
  return ws;
}

function buildGuestSheet(
  invites: GuestInvite[],
  members: FamilyMember[]
): XLSX.WorkSheet {
  const memberMap = new Map(members.map((m) => [m.id, m.name]));
  const rows: Record<string, string | number>[] = [];

  for (const inv of invites) {
    const ownerName = memberMap.get(inv.ownerId) || '';
    const inviteTags = inv.tags.join(', ');
    const categoryLabel = getGuestCategoryLabel(getInviteCategory(inv));

    rows.push({
      Category: categoryLabel,
      'Invite / Family': inv.title,
      'Guest Name': inv.title,
      'Devanagari Name': inv.titleDevanagari || '',
      Relation: 'Primary Invitee',
      'RSVP Status': inv.rsvp.toUpperCase(),
      'Invite Tags': inviteTags,
      'Member Tags': '',
      City: inv.city || '',
      Phone: inv.phone || '',
      'Managed By': ownerName,
      Notes: inv.notes || '',
    });

    for (const gm of inv.members) {
      rows.push({
        Category: categoryLabel,
        'Invite / Family': inv.title,
        'Guest Name': gm.name,
        'Devanagari Name': gm.nameDevanagari || '',
        Relation: gm.relation || 'Member',
        'RSVP Status': gm.rsvp.toUpperCase(),
        'Invite Tags': inviteTags,
        'Member Tags': gm.tags.join(', '),
        City: inv.city || '',
        Phone: inv.phone || '',
        'Managed By': ownerName,
        Notes: inv.notes || '',
      });
    }
  }

  if (rows.length === 0) {
    rows.push({
      Category: '',
      'Invite / Family': 'No guests yet',
      'Guest Name': '',
      'Devanagari Name': '',
      Relation: '',
      'RSVP Status': '',
      'Invite Tags': '',
      'Member Tags': '',
      City: '',
      Phone: '',
      'Managed By': '',
      Notes: '',
    });
  }

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 14 },
    { wch: 26 },
    { wch: 24 },
    { wch: 24 },
    { wch: 14 },
    { wch: 14 },
    { wch: 28 },
    { wch: 24 },
    { wch: 16 },
    { wch: 16 },
    { wch: 14 },
    { wch: 28 },
  ];
  return ws;
}

export function exportBudgetExcel(
  computedEntries: ComputedEntry[],
  members: FamilyMember[]
): void {
  const wb = XLSX.utils.book_new();
  const ws = buildBudgetSheet(computedEntries, members);
  XLSX.utils.book_append_sheet(wb, ws, 'Budget');
  XLSX.writeFile(
    wb,
    `saumya-wedding-budget-${new Date().toISOString().slice(0, 10)}.xlsx`
  );
}

export function exportGuestListExcel(
  invites: GuestInvite[],
  members: FamilyMember[]
): void {
  const wb = XLSX.utils.book_new();
  const ws = buildGuestSheet(invites, members);
  XLSX.utils.book_append_sheet(wb, ws, 'Guest List');
  XLSX.writeFile(
    wb,
    `saumya-wedding-guests-${new Date().toISOString().slice(0, 10)}.xlsx`
  );
}

export function exportFullWorkbookExcel(
  computedEntries: ComputedEntry[],
  invites: GuestInvite[],
  members: FamilyMember[]
): void {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    buildBudgetSheet(computedEntries, members),
    'Budget'
  );
  XLSX.utils.book_append_sheet(
    wb,
    buildGuestSheet(invites, members),
    'Guest List'
  );
  XLSX.writeFile(
    wb,
    `saumya-wedding-manager-${new Date().toISOString().slice(0, 10)}.xlsx`
  );
}
