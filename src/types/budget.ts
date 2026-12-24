export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export type EntryStatus = 'planned' | 'booked' | 'paid';

export type RsvpStatus = 'pending' | 'invited' | 'confirmed' | 'declined';

export type GuestCategory = 'relatives' | 'doctors' | 'friends' | 'dapora' | 'others';

export const GUEST_CATEGORIES: { id: GuestCategory; label: string }[] = [
  { id: 'relatives', label: 'Relatives' },
  { id: 'doctors', label: 'Doctors' },
  { id: 'friends', label: 'Friends' },
  { id: 'dapora', label: 'Dapora' },
  { id: 'others', label: 'Others' },
];

export function getInviteCategory(invite: Pick<GuestInvite, 'category'>): GuestCategory {
  if (
    invite.category === 'relatives' ||
    invite.category === 'doctors' ||
    invite.category === 'friends' ||
    invite.category === 'dapora' ||
    invite.category === 'others'
  ) {
    return invite.category;
  }
  return 'others';
}

export function getGuestCategoryLabel(category: GuestCategory): string {
  return GUEST_CATEGORIES.find((c) => c.id === category)?.label || 'Others';
}

export interface GuestMember {
  id: string;
  name: string;
  nameDevanagari?: string;
  relation?: string;
  rsvp: RsvpStatus;
  tags: string[];
}

export interface GuestInvite {
  id: string;
  title: string;
  titleDevanagari?: string;
  category?: GuestCategory;
  rsvp: RsvpStatus;
  ownerId: string;
  phone?: string;
  city?: string;
  notes?: string;
  tags: string[];
  members: GuestMember[];
  updatedAt: string;
  updatedBy: string;
}

export interface FamilyMember {
  id: string;
  name: string;
  role: string;
  color: string; // hex color for avatar & charts
}

export interface BudgetEntry {
  id: string;
  title: string;
  planned: number;
  actual: number;
  status: EntryStatus;
  ownerId: string;
  vendor?: string;
  notes?: string;
  updatedAt: string;
  updatedBy: string;
  children: BudgetEntry[];
}

export interface ComputedEntry extends BudgetEntry {
  computedPlanned: number;
  computedActual: number;
  delta: number; // computedPlanned - computedActual (>= 0 means under/on budget, < 0 means over budget)
  percentUsed: number;
  hasChildren: boolean;
  leafCount: number;
  children: ComputedEntry[];
}

export interface ActivityItem {
  id: string;
  memberId: string;
  memberName: string;
  action: string;
  targetTitle: string;
  timestamp: string;
}

export interface BudgetWorkspace {
  title: string;
  weddingDate: string;
  currency: CurrencyCode;
  members: FamilyMember[];
  entries: BudgetEntry[];
  guests?: GuestInvite[];
  guestTags?: string[];
  activityLog: ActivityItem[];
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  roomCode: string;
}
