import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRightLeft,
  ChevronDown,
  ChevronRight,
  FileSpreadsheet,
  MapPin,
  Pencil,
  Phone,
  Search,
  Tag,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  FamilyMember,
  getGuestCategoryLabel,
  getInviteCategory,
  GUEST_CATEGORIES,
  GuestCategory,
  GuestInvite,
  GuestMember,
  RsvpStatus,
} from '../types/budget';

interface GuestListViewProps {
  invites: GuestInvite[];
  members: FamilyMember[];
  availableTags: string[];
  onAddInvite: (defaultCategory?: GuestCategory) => void;
  onEditInvite: (invite: GuestInvite) => void;
  onMoveInviteCategory: (invite: GuestInvite, targetCategory: GuestCategory) => void;
  onDeleteInvite: (invite: GuestInvite) => void;
  onAddGuestMember: (invite: GuestInvite) => void;
  onEditGuestMember: (invite: GuestInvite, member: GuestMember) => void;
  onDeleteGuestMember: (invite: GuestInvite, member: GuestMember) => void;
  onExportExcel: () => void;
}

const CATEGORY_BADGE: Record<GuestCategory, { label: string; cls: string }> = {
  relatives: {
    label: 'Relatives',
    cls: 'bg-rose-50 text-rose-800 border border-rose-200/80',
  },
  doctors: {
    label: 'Doctors',
    cls: 'bg-teal-50 text-teal-800 border border-teal-200/80',
  },
  friends: {
    label: 'Friends',
    cls: 'bg-indigo-50 text-indigo-800 border border-indigo-200/80',
  },
  dapora: {
    label: 'Dapora',
    cls: 'bg-sky-50 text-sky-800 border border-sky-200/80',
  },
  others: {
    label: 'Others',
    cls: 'bg-stone-100 text-stone-700 border border-stone-200/80',
  },
};

const RSVP_BADGE: Record<RsvpStatus, { label: string; cls: string }> = {
  pending: { label: 'Not Invited', cls: 'bg-stone-100 text-stone-600' },
  invited: { label: 'Invited', cls: 'bg-amber-100 text-amber-800' },
  confirmed: { label: 'Confirmed', cls: 'bg-emerald-100 text-emerald-800' },
  declined: { label: 'Declined', cls: 'bg-rose-100 text-rose-700' },
};

function getInviteHeadcount(invite: GuestInvite): number {
  return 1 + invite.members.length;
}

function getConfirmedCount(invite: GuestInvite): number {
  const primaryConfirmed = invite.rsvp === 'confirmed' ? 1 : 0;
  const membersConfirmed = invite.members.filter(
    (m) => m.rsvp === 'confirmed'
  ).length;
  return primaryConfirmed + membersConfirmed;
}

export const GuestListView: React.FC<GuestListViewProps> = ({
  invites,
  members,
  availableTags,
  onAddInvite,
  onEditInvite,
  onMoveInviteCategory,
  onDeleteInvite,
  onAddGuestMember,
  onEditGuestMember,
  onDeleteGuestMember,
  onExportExcel,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | GuestCategory>('all');
  const [search, setSearch] = useState('');
  const [selectedRsvp, setSelectedRsvp] = useState<'all' | RsvpStatus>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(invites.map((i) => i.id))
  );
  const [openMoveMenuId, setOpenMoveMenuId] = useState<string | null>(null);
  const moveMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMoveMenuId) return;
    const handleOutside = (e: MouseEvent) => {
      if (moveMenuRef.current && !moveMenuRef.current.contains(e.target as Node)) {
        setOpenMoveMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [openMoveMenuId]);

  const memberMap = useMemo(() => {
    const map = new Map<string, FamilyMember>();
    members.forEach((m) => map.set(m.id, m));
    return map;
  }, [members]);

  const categoryCounts = useMemo(() => {
    const counts: Record<GuestCategory, { invites: number; guests: number }> = {
      relatives: { invites: 0, guests: 0 },
      doctors: { invites: 0, guests: 0 },
      friends: { invites: 0, guests: 0 },
      dapora: { invites: 0, guests: 0 },
      others: { invites: 0, guests: 0 },
    };
    for (const inv of invites) {
      const cat = getInviteCategory(inv);
      counts[cat].invites += 1;
      counts[cat].guests += getInviteHeadcount(inv);
    }
    return counts;
  }, [invites]);

  const categoryInvites = useMemo(() => {
    if (selectedCategory === 'all') return invites;
    return invites.filter((inv) => getInviteCategory(inv) === selectedCategory);
  }, [invites, selectedCategory]);

  const stats = useMemo(() => {
    const totalInvites = categoryInvites.length;
    const totalGuests = categoryInvites.reduce((s, i) => s + getInviteHeadcount(i), 0);
    const confirmedGuests = categoryInvites.reduce((s, i) => s + getConfirmedCount(i), 0);
    const pendingInvites = categoryInvites.filter(
      (i) => i.rsvp === 'invited' || i.rsvp === 'pending'
    ).length;
    return { totalInvites, totalGuests, confirmedGuests, pendingInvites };
  }, [categoryInvites]);

  // Collect all tags actually used or saved, with headcount (within active category)
  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    availableTags.forEach((t) => counts.set(t, 0));

    for (const inv of categoryInvites) {
      const invTags = new Set(inv.tags);
      invTags.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1));
      for (const gm of inv.members) {
        const combined = new Set([...invTags, ...gm.tags]);
        combined.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1));
      }
    }
    return Array.from(counts.entries()).filter(([, c]) => c > 0);
  }, [categoryInvites, availableTags]);

  const filteredInvites = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categoryInvites.filter((inv) => {
      if (selectedRsvp !== 'all' && inv.rsvp !== selectedRsvp) {
        const hasMemberRsvp = inv.members.some((m) => m.rsvp === selectedRsvp);
        if (!hasMemberRsvp) return false;
      }

      if (selectedTag !== 'all') {
        const invHasTag = inv.tags.some(
          (t) => t.toLowerCase() === selectedTag.toLowerCase()
        );
        const memberHasTag = inv.members.some((m) =>
          m.tags.some((t) => t.toLowerCase() === selectedTag.toLowerCase())
        );
        if (!invHasTag && !memberHasTag) return false;
      }

      if (!q) return true;
      return (
        inv.title.toLowerCase().includes(q) ||
        (inv.titleDevanagari && inv.titleDevanagari.toLowerCase().includes(q)) ||
        (inv.city && inv.city.toLowerCase().includes(q)) ||
        inv.tags.some((t) => t.toLowerCase().includes(q)) ||
        inv.members.some(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            (m.nameDevanagari && m.nameDevanagari.toLowerCase().includes(q)) ||
            (m.relation && m.relation.toLowerCase().includes(q)) ||
            m.tags.some((t) => t.toLowerCase().includes(q))
        )
      );
    });
  }, [categoryInvites, search, selectedRsvp, selectedTag]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-5 pb-20">
      {/* Category Tabs */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-1.5 shadow-2xs grid grid-cols-2 sm:grid-cols-5 gap-1.5">
        <button
          type="button"
          onClick={() => {
            setSelectedCategory('all');
            setSelectedTag('all');
          }}
          className={`col-span-2 sm:col-span-1 flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <span>All</span>
          <span
            className={`text-[11px] px-2 py-0.5 rounded-full tabular-nums ${
              selectedCategory === 'all'
                ? 'bg-white/20 text-white'
                : 'bg-stone-100 text-stone-600'
            }`}
          >
            {invites.length}
          </span>
        </button>

        {GUEST_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.id;
          const counts = categoryCounts[cat.id];
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.id);
                setSelectedTag('all');
              }}
              className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-rose-800 text-white shadow-xs'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              <span className="truncate">{cat.label}</span>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-full tabular-nums shrink-0 ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-stone-100 text-stone-600'
                }`}
                title={`${counts.invites} invites • ${counts.guests} guests`}
              >
                {counts.invites}
              </span>
            </button>
          );
        })}
      </div>

      {/* Guest Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
            Total Invites
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold text-stone-900 tabular-nums">
            {stats.totalInvites}
          </div>
          <p className="text-xs text-stone-500 mt-1">Families / Groups</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
            Total Headcount
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold text-stone-900 tabular-nums">
            {stats.totalGuests}
          </div>
          <p className="text-xs text-stone-500 mt-1">Nested members included</p>
        </div>

        <div className="bg-emerald-50/70 rounded-2xl border border-emerald-200 p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
            <span>Confirmed</span>
            <UserCheck className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold text-emerald-700 tabular-nums">
            {stats.confirmedGuests}
          </div>
          <p className="text-xs text-emerald-700 mt-1">Guests attending</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
            Pending RSVP
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold text-amber-700 tabular-nums">
            {stats.pendingInvites}
          </div>
          <p className="text-xs text-stone-500 mt-1">Invites awaiting reply</p>
        </div>
      </div>

      {/* Toolbar & Filters */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invite, member name, city, tag..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-stone-200 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-700/20 focus:border-rose-700"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedRsvp}
              onChange={(e) =>
                setSelectedRsvp(e.target.value as 'all' | RsvpStatus)
              }
              className="px-3 py-2 rounded-xl border border-stone-200 text-base sm:text-xs font-medium bg-white focus:outline-none"
            >
              <option value="all">All RSVP Statuses</option>
              <option value="confirmed">Confirmed</option>
              <option value="invited">Invited</option>
              <option value="pending">Not Invited</option>
              <option value="declined">Declined</option>
            </select>

            <button
              onClick={onExportExcel}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200/70 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export Excel</span>
            </button>
          </div>
        </div>

        {/* Tag Filter Chips */}
        {tagCounts.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-stone-100">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400 mr-1">
              Filter by Tag:
            </span>
            <button
              onClick={() => setSelectedTag('all')}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                selectedTag === 'all'
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              All
            </button>
            {tagCounts.map(([tag, count]) => (
              <button
                key={tag}
                onClick={() =>
                  setSelectedTag(selectedTag === tag ? 'all' : tag)
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                  selectedTag === tag
                    ? 'bg-rose-800 text-white'
                    : 'bg-rose-50 text-rose-900 hover:bg-rose-100 border border-rose-200/70'
                }`}
              >
                <Tag className="w-3 h-3" />
                <span>{tag}</span>
                <span className="opacity-75">({count})</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Invites List */}
      {filteredInvites.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center">
          <p className="text-stone-500 text-sm mb-4">
            {categoryInvites.length === 0
              ? selectedCategory === 'all'
                ? 'No invites added yet. Start by adding your first family or group invite.'
                : `No invites in ${getGuestCategoryLabel(selectedCategory)} yet.`
              : 'No invites match your search or tag filter.'}
          </p>
          {categoryInvites.length === 0 && (
            <button
              onClick={() =>
                onAddInvite(selectedCategory === 'all' ? 'others' : selectedCategory)
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-rose-800 text-white hover:bg-rose-900 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              {selectedCategory === 'all'
                ? 'Add First Invite'
                : `Add Invite to ${getGuestCategoryLabel(selectedCategory)}`}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredInvites.map((invite) => {
            const isExpanded = expandedIds.has(invite.id);
            const owner = memberMap.get(invite.ownerId);
            const rsvpInfo = RSVP_BADGE[invite.rsvp] || RSVP_BADGE.invited;
            const inviteCategory = getInviteCategory(invite);
            const categoryInfo = CATEGORY_BADGE[inviteCategory];
            const otherCategories = GUEST_CATEGORIES.filter(
              (c) => c.id !== inviteCategory
            );
            const headcount = getInviteHeadcount(invite);

            return (
              <div
                key={invite.id}
                className="bg-white rounded-2xl border border-stone-200/90 shadow-2xs"
              >
                {/* Invite Header Row */}
                <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <button
                      onClick={() => toggleExpand(invite.id)}
                      className="mt-0.5 p-1 rounded-lg hover:bg-stone-100 text-stone-500 cursor-pointer shrink-0"
                      title={isExpanded ? 'Collapse members' : 'Expand members'}
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-stone-900 text-base">
                          {invite.title}
                        </span>
                        {invite.titleDevanagari && (
                          <span className="text-sm font-medium text-stone-600">
                            ({invite.titleDevanagari})
                          </span>
                        )}
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${categoryInfo.cls}`}
                        >
                          {categoryInfo.label}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${rsvpInfo.cls}`}
                        >
                          {rsvpInfo.label}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-stone-100 text-stone-700">
                          <Users className="w-3 h-3" />
                          {headcount} {headcount === 1 ? 'guest' : 'guests'}
                          {invite.members.length > 0 && (
                            <span className="text-stone-500 font-normal">
                              (1 + {invite.members.length})
                            </span>
                          )}
                        </span>
                        {owner && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-600 bg-stone-100 px-2 py-0.5 rounded-full">
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: owner.color }}
                            />
                            {owner.name}
                          </span>
                        )}
                      </div>

                      {(invite.city || invite.phone || invite.notes) && (
                        <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500">
                          {invite.city && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {invite.city}
                            </span>
                          )}
                          {invite.phone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="w-3 h-3" />
                              {invite.phone}
                            </span>
                          )}
                          {invite.notes && <span>• {invite.notes}</span>}
                        </div>
                      )}

                      {invite.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {invite.tags.map((tag) => (
                            <span
                              key={tag}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-rose-50 text-rose-800 border border-rose-200/70"
                            >
                              <Tag className="w-2.5 h-2.5" />
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-end gap-1.5 pl-7 md:pl-0">
                    <div
                      className="relative"
                      ref={openMoveMenuId === invite.id ? moveMenuRef : undefined}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMoveMenuId((prev) =>
                            prev === invite.id ? null : invite.id
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200/80 cursor-pointer"
                        title="Shift invite to another category"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        <span>Shift</span>
                      </button>

                      {openMoveMenuId === invite.id && (
                        <div className="absolute right-0 mt-1.5 w-44 bg-white rounded-xl border border-stone-200 shadow-lg py-1.5 z-30">
                          <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                            Shift to category
                          </div>
                          {otherCategories.map((cat) => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => {
                                setOpenMoveMenuId(null);
                                onMoveInviteCategory(invite, cat.id);
                              }}
                              className="w-full text-left px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-rose-50 hover:text-rose-900 flex items-center justify-between cursor-pointer"
                            >
                              <span>{cat.label}</span>
                              <ArrowRightLeft className="w-3 h-3 opacity-60" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => {
                        setExpandedIds((prev) => new Set(prev).add(invite.id));
                        onAddGuestMember(invite);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-semibold text-rose-800 bg-rose-50 hover:bg-rose-100 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Add Member</span>
                    </button>
                    <button
                      onClick={() => onEditInvite(invite)}
                      className="p-2 sm:p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 cursor-pointer"
                      title="Edit invite"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDeleteInvite(invite)}
                      className="p-2 sm:p-1.5 rounded-lg text-stone-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                      title="Delete invite"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Nested Members */}
                {isExpanded && (
                  <div className="border-t border-stone-100 bg-stone-50/50 rounded-b-2xl overflow-hidden">
                    {invite.members.length === 0 ? (
                      <div className="px-4 py-3 pl-10 text-xs text-stone-400 flex items-center justify-between">
                        <span>
                          Primary invitee only (1 guest). Add additional members if needed.
                        </span>
                        <button
                          onClick={() => onAddGuestMember(invite)}
                          className="text-rose-800 font-semibold hover:underline cursor-pointer"
                        >
                          + Add first member
                        </button>
                      </div>
                    ) : (
                      <div className="divide-y divide-stone-100">
                        {invite.members.map((gm) => {
                          const mRsvp = RSVP_BADGE[gm.rsvp] || RSVP_BADGE.confirmed;
                          return (
                            <div
                              key={gm.id}
                              className="px-4 py-2.5 pl-8 sm:pl-11 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-stone-100/50"
                            >
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-medium text-stone-900">
                                    {gm.name}
                                  </span>
                                  {gm.nameDevanagari && (
                                    <span className="text-xs font-medium text-stone-600">
                                      ({gm.nameDevanagari})
                                    </span>
                                  )}
                                  {gm.relation && (
                                    <span className="text-xs text-stone-500">
                                      ({gm.relation})
                                    </span>
                                  )}
                                  <span
                                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${mRsvp.cls}`}
                                  >
                                    {mRsvp.label}
                                  </span>
                                </div>
                                {gm.tags.length > 0 && (
                                  <div className="flex flex-wrap gap-1">
                                    {gm.tags.map((t) => (
                                      <span
                                        key={t}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-white text-stone-700 border border-stone-200"
                                      >
                                        <Tag className="w-2.5 h-2.5 text-stone-400" />
                                        {t}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center justify-end gap-1 shrink-0">
                                <button
                                  onClick={() => onEditGuestMember(invite, gm)}
                                  className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-200/60 cursor-pointer"
                                  title="Edit member"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => onDeleteGuestMember(invite, gm)}
                                  className="p-1.5 rounded-lg text-stone-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                                  title="Remove member"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Fixed Add Invite Button */}
      <button
        type="button"
        onClick={() =>
          onAddInvite(selectedCategory === 'all' ? 'others' : selectedCategory)
        }
        className="fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-40 inline-flex items-center gap-2 px-5 py-3.5 rounded-full text-sm font-semibold bg-rose-800 text-white hover:bg-rose-900 active:scale-[0.98] shadow-lg shadow-rose-950/25 ring-1 ring-white/20 transition-all cursor-pointer"
        title={
          selectedCategory === 'all'
            ? 'Add Invite'
            : `Add Invite to ${getGuestCategoryLabel(selectedCategory)}`
        }
      >
        <UserPlus className="w-4 h-4" />
        <span>
          {selectedCategory === 'all'
            ? 'Add Invite'
            : `Add to ${getGuestCategoryLabel(selectedCategory)}`}
        </span>
      </button>
    </div>
  );
};
