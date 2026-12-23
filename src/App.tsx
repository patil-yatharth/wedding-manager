import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Cloud,
  FolderTree,
  Heart,
  LayoutDashboard,
  Scale,
  Settings2,
  Users,
  X,
} from 'lucide-react';
import {
  BudgetEntry,
  BudgetWorkspace,
  ComputedEntry,
  CurrencyCode,
  EntryStatus,
  FamilyMember,
  getGuestCategoryLabel,
  getInviteCategory,
  GuestCategory,
  GuestInvite,
  GuestMember,
  RsvpStatus,
  SupabaseConfig,
} from './types/budget';
import { DEFAULT_WORKSPACE, EMPTY_WORKSPACE } from './data/defaultBudget';
import {
  addEntryToTree,
  computeTree,
  deleteEntryFromTree,
  updateEntryInTree,
} from './utils/budgetTree';
import {
  exportBudgetExcel,
  exportFullWorkbookExcel,
  exportGuestListExcel,
} from './utils/excelExport';
import {
  clearFamilyPasscode,
  createCloudClient,
  fetchCloudMeta,
  fetchCloudWorkspace,
  loadActiveMemberId,
  loadFamilyPasscode,
  loadLocalWorkspace,
  loadSupabaseEnv,
  pushCloudWorkspace,
  saveActiveMemberId,
  saveFamilyPasscode,
  saveLocalWorkspace,
  VersionConflictError,
} from './services/storage';
import { DashboardView } from './components/DashboardView';
import { BudgetTreeView } from './components/BudgetTreeView';
import { ComparisonView } from './components/ComparisonView';
import { EntryModal } from './components/EntryModal';
import { TeamAndSyncModal } from './components/TeamAndSyncModal';
import { GuestListView } from './components/GuestListView';
import { GuestInviteModal } from './components/GuestInviteModal';
import { GuestMemberModal } from './components/GuestMemberModal';
import { PasscodeGate } from './components/PasscodeGate';
import { ConfirmActionModal } from './components/ConfirmActionModal';

type ActiveTab = 'dashboard' | 'ledger' | 'comparison' | 'guests';

function collectAllParentIds(entries: BudgetEntry[]): string[] {
  const ids: string[] = [];
  for (const e of entries) {
    if (e.children.length > 0) {
      ids.push(e.id);
      ids.push(...collectAllParentIds(e.children));
    }
  }
  return ids;
}

export function App() {
  const [workspace, setWorkspace] = useState<BudgetWorkspace>(() => {
    const local = loadLocalWorkspace();
    if (!local) return DEFAULT_WORKSPACE;
    if (local.title === "Sister's Wedding Budget") {
      return { ...local, title: "Saumya's Wedding Manager" };
    }
    return local;
  });

  const [activeMemberId, setActiveMemberId] = useState<string>(() => {
    return loadActiveMemberId() || DEFAULT_WORKSPACE.members[0].id;
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(workspace.entries.map((e) => e.id))
  );

  // Modals
  const [entryModal, setEntryModal] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    parentId: string | null;
    parentTitle?: string;
    entry?: ComputedEntry | null;
  }>({
    isOpen: false,
    mode: 'create',
    parentId: null,
  });

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [inviteModal, setInviteModal] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    invite?: GuestInvite | null;
    defaultCategory?: GuestCategory;
  }>({ isOpen: false, mode: 'create', defaultCategory: 'others' });

  const [guestMemberModal, setGuestMemberModal] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    invite: GuestInvite | null;
    member?: GuestMember | null;
  }>({ isOpen: false, mode: 'create', invite: null });

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmButtonLabel?: string;
    tone?: 'danger' | 'warning';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  // Cloud sync state (URL & key from backend/.env; secret passcode from user)
  const supabaseEnv = useMemo(() => loadSupabaseEnv(), []);
  const [familyPasscode, setFamilyPasscode] = useState<string | null>(() =>
    loadFamilyPasscode()
  );
  const supabaseConfig = useMemo<SupabaseConfig | null>(() => {
    if (!supabaseEnv || !familyPasscode) return null;
    return { ...supabaseEnv, roomCode: familyPasscode };
  }, [supabaseEnv, familyPasscode]);
  const [syncStatus, setSyncStatus] = useState<
    'local' | 'connecting' | 'synced' | 'error'
  >(supabaseConfig ? 'connecting' : 'local');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [isSyncingNow, setIsSyncingNow] = useState(false);
  const skipNextCloudPushRef = useRef(false);
  const lastSyncedJsonRef = useRef<string>('');
  const lastSyncedVersionRef = useRef<number | null>(null);
  const pendingPushRef = useRef(false);

  const computedEntries = useMemo(
    () => computeTree(workspace.entries),
    [workspace.entries]
  );

  const activeMember = useMemo(
    () =>
      workspace.members.find((m) => m.id === activeMemberId) ||
      workspace.members[0],
    [workspace.members, activeMemberId]
  );

  const guests = useMemo(() => workspace.guests || [], [workspace.guests]);

  const availableGuestTags = useMemo(() => {
    const seen = new Map<string, string>();
    const add = (t: string) => {
      const k = t.trim().toLowerCase();
      if (k && !seen.has(k)) seen.set(k, t.trim());
    };
    (workspace.guestTags || []).forEach(add);
    guests.forEach((inv) => {
      inv.tags.forEach(add);
      inv.members.forEach((m) => m.tags.forEach(add));
    });
    return Array.from(seen.values());
  }, [workspace.guestTags, guests]);

  // Persist locally on every change
  useEffect(() => {
    saveLocalWorkspace(workspace);
  }, [workspace]);

  useEffect(() => {
    saveActiveMemberId(activeMemberId);
  }, [activeMemberId]);

  const cloudClientRef = useRef<ReturnType<typeof createCloudClient> | null>(null);

  // Cloud sync lifecycle
  useEffect(() => {
    if (!supabaseConfig) {
      cloudClientRef.current = null;
      setSyncStatus('local');
      setSyncError(null);
      return;
    }

    let cancelled = false;
    let client: ReturnType<typeof createCloudClient>;

    try {
      const url = supabaseConfig.url.trim();
      const key = supabaseConfig.anonKey.trim();
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        throw new Error(
          'Supabase URL must start with https:// (e.g. https://xxxx.supabase.co)'
        );
      }
      client = createCloudClient({
        url,
        anonKey: key,
      });
      cloudClientRef.current = client;
    } catch (err) {
      cloudClientRef.current = null;
      setSyncStatus('error');
      setSyncError(
        err instanceof Error ? err.message : 'Invalid Supabase URL or Key'
      );
      return;
    }

    setSyncStatus('connecting');
    setSyncError(null);

    const normalizeRemote = (remote: Partial<BudgetWorkspace>): BudgetWorkspace => ({
      ...DEFAULT_WORKSPACE,
      ...remote,
      members:
        Array.isArray(remote.members) && remote.members.length > 0
          ? remote.members
          : DEFAULT_WORKSPACE.members,
      entries: Array.isArray(remote.entries) ? remote.entries : [],
      guests: Array.isArray(remote.guests) ? remote.guests : [],
      guestTags: Array.isArray(remote.guestTags) ? remote.guestTags : [],
      activityLog: Array.isArray(remote.activityLog) ? remote.activityLog : [],
    });

    (async () => {
      try {
        const remote = await fetchCloudWorkspace(
          client,
          supabaseConfig.roomCode
        );
        if (cancelled) return;
        if (remote) {
          const normalized = normalizeRemote(remote.workspace);
          lastSyncedJsonRef.current = JSON.stringify(normalized);
          lastSyncedVersionRef.current = remote.version;
          skipNextCloudPushRef.current = true;
          setWorkspace(normalized);
        } else {
          lastSyncedJsonRef.current = JSON.stringify(workspace);
          const meta = await pushCloudWorkspace(
            client,
            supabaseConfig.roomCode,
            workspace,
            null
          );
          if (meta) {
            lastSyncedVersionRef.current = meta.version;
          }
        }
        if (!cancelled) setSyncStatus('synced');
      } catch (err) {
        if (!cancelled) {
          const msg =
            err instanceof Error
              ? err.message
              : typeof err === 'object' && err !== null && 'message' in err
                ? String((err as { message: unknown }).message)
                : 'Failed to connect to Supabase. Check URL, key, and schema.';
          if (msg.toLowerCase().includes('incorrect family passcode')) {
            clearFamilyPasscode();
            setFamilyPasscode(null);
            return;
          }
          setSyncStatus('error');
          setSyncError(msg);
        }
      }
    })();

    const applyRemoteIfNew = (
      remote: Partial<BudgetWorkspace>,
      version: number | null = null
    ) => {
      const normalized = normalizeRemote(remote);
      const json = JSON.stringify(normalized);
      if (version !== null) {
        lastSyncedVersionRef.current = version;
      }
      if (json === lastSyncedJsonRef.current) return;
      lastSyncedJsonRef.current = json;
      skipNextCloudPushRef.current = true;
      setWorkspace(normalized);
    };

    let channel: ReturnType<typeof client.channel> | null = null;
    try {
      channel = client
        .channel(`room-${supabaseConfig.roomCode}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'budget_rooms',
            filter: `room_code=eq.${supabaseConfig.roomCode}`,
          },
          (payload) => {
            const row = payload.new as {
              data?: Partial<BudgetWorkspace>;
              version?: number;
            };
            if (row?.data) {
              applyRemoteIfNew(
                row.data,
                typeof row.version === 'number' ? row.version : null
              );
            }
          }
        )
        .subscribe();
    } catch {
      // Realtime subscription failure shouldn't crash the app
    }

    const pullLatest = async () => {
      if (cancelled || pendingPushRef.current) return;
      try {
        // Lightweight metadata check first (~50 bytes) to avoid re-downloading
        // the full JSON payload when nothing changed.
        if (lastSyncedVersionRef.current !== null) {
          try {
            const meta = await fetchCloudMeta(client, supabaseConfig.roomCode);
            if (cancelled || pendingPushRef.current) return;
            if (meta && meta.version === lastSyncedVersionRef.current) {
              return;
            }
          } catch {
            // If get_wedding_room_meta is not installed yet, fall through to full fetch
          }
        }

        const remote = await fetchCloudWorkspace(client, supabaseConfig.roomCode);
        if (!cancelled && remote && !pendingPushRef.current) {
          applyRemoteIfNew(remote.workspace, remote.version);
        }
      } catch {
        // Silent background refresh
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void pullLatest();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    const pollTimer = setInterval(pullLatest, 5000);

    return () => {
      cancelled = true;
      clearInterval(pollTimer);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      if (channel) {
        client.removeChannel(channel);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabaseConfig]);

  // Debounced push to cloud when workspace changes
  useEffect(() => {
    const client = cloudClientRef.current;
    if (!supabaseConfig || !client || syncStatus !== 'synced') return;
    if (skipNextCloudPushRef.current) {
      skipNextCloudPushRef.current = false;
      return;
    }

    const json = JSON.stringify(workspace);
    if (json === lastSyncedJsonRef.current) return;

    pendingPushRef.current = true;
    const timer = setTimeout(async () => {
      setIsSyncingNow(true);
      try {
        const meta = await pushCloudWorkspace(
          client,
          supabaseConfig.roomCode,
          workspace,
          lastSyncedVersionRef.current
        );
        lastSyncedJsonRef.current = json;
        if (meta) {
          lastSyncedVersionRef.current = meta.version;
        }
        setSyncError(null);
      } catch (err) {
        if (err instanceof VersionConflictError) {
          // Another tab/device saved a newer version — pull it instead of overwriting
          try {
            const latest = await fetchCloudWorkspace(
              client,
              supabaseConfig.roomCode
            );
            if (latest) {
              const normalized: BudgetWorkspace = {
                ...DEFAULT_WORKSPACE,
                ...latest.workspace,
                members:
                  Array.isArray(latest.workspace.members) &&
                  latest.workspace.members.length > 0
                    ? latest.workspace.members
                    : DEFAULT_WORKSPACE.members,
                entries: Array.isArray(latest.workspace.entries)
                  ? latest.workspace.entries
                  : [],
                guests: Array.isArray(latest.workspace.guests)
                  ? latest.workspace.guests
                  : [],
                guestTags: Array.isArray(latest.workspace.guestTags)
                  ? latest.workspace.guestTags
                  : [],
                activityLog: Array.isArray(latest.workspace.activityLog)
                  ? latest.workspace.activityLog
                  : [],
              };
              lastSyncedJsonRef.current = JSON.stringify(normalized);
              lastSyncedVersionRef.current = latest.version;
              skipNextCloudPushRef.current = true;
              setWorkspace(normalized);
            }
          } catch {
            // If pulling latest also fails, leave notice so user can refresh
          }
          setSyncNotice(
            'Another family member saved newer changes just now. We loaded the latest version so nothing was overwritten — please re-apply your last edit.'
          );
          return;
        }

        const msg =
          err instanceof Error
            ? err.message
            : typeof err === 'object' && err !== null && 'message' in err
              ? String((err as { message: unknown }).message)
              : 'Failed to push update';
        setSyncStatus('error');
        setSyncError(msg);
      } finally {
        pendingPushRef.current = false;
        setIsSyncingNow(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
    };
  }, [workspace, supabaseConfig, syncStatus]);

  const mutateWorkspace = useCallback(
    (
      updater: (prev: BudgetWorkspace) => BudgetWorkspace,
      activity?: { action: string; targetTitle: string }
    ) => {
      setWorkspace((prev) => {
        const next = updater(prev);
        if (!activity) return next;
        const member =
          next.members.find((m) => m.id === activeMemberId) || next.members[0];
        const newLog = {
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          memberId: member.id,
          memberName: member.name,
          action: activity.action,
          targetTitle: activity.targetTitle,
          timestamp: new Date().toISOString(),
        };
        return {
          ...next,
          activityLog: [newLog, ...next.activityLog].slice(0, 30),
        };
      });
    },
    [activeMemberId]
  );

  const handleToggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleExpandAll = () => {
    setExpandedIds(new Set(collectAllParentIds(workspace.entries)));
  };

  const handleCollapseAll = () => {
    setExpandedIds(new Set());
  };

  const handleSaveEntryModal = (data: {
    title: string;
    planned: number;
    actual: number;
    status: EntryStatus;
    ownerId: string;
    vendor: string;
    notes: string;
  }) => {
    const now = new Date().toISOString();

    if (entryModal.mode === 'create') {
      const newEntry: BudgetEntry = {
        id: `ent-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: data.title,
        planned: data.planned,
        actual: data.actual,
        status: data.status,
        ownerId: data.ownerId,
        vendor: data.vendor || undefined,
        notes: data.notes || undefined,
        updatedAt: now,
        updatedBy: activeMember.name,
        children: [],
      };

      mutateWorkspace(
        (prev) => ({
          ...prev,
          entries: addEntryToTree(prev.entries, entryModal.parentId, newEntry),
        }),
        {
          action: entryModal.parentId ? 'added sub-entry' : 'created group',
          targetTitle: data.title,
        }
      );

      if (entryModal.parentId) {
        setExpandedIds((prev) => new Set(prev).add(entryModal.parentId!));
      }
    } else if (entryModal.entry) {
      const targetId = entryModal.entry.id;
      mutateWorkspace(
        (prev) => ({
          ...prev,
          entries: updateEntryInTree(prev.entries, targetId, {
            title: data.title,
            planned: data.planned,
            actual: data.actual,
            status: data.status,
            ownerId: data.ownerId,
            vendor: data.vendor || undefined,
            notes: data.notes || undefined,
            updatedAt: now,
            updatedBy: activeMember.name,
          }),
        }),
        {
          action: 'updated',
          targetTitle: data.title,
        }
      );
    }
  };

  const handleDeleteEntry = (entry: ComputedEntry) => {
    const msg = entry.hasChildren
      ? `Delete "${entry.title}" and all ${entry.children.length} nested sub-entries? This cannot be undone.`
      : `Delete "${entry.title}"? This cannot be undone.`;
    setConfirmModal({
      isOpen: true,
      title: 'Delete Budget Entry',
      message: msg,
      confirmButtonLabel: 'Delete Entry',
      tone: 'danger',
      onConfirm: () => {
        mutateWorkspace(
          (prev) => ({
            ...prev,
            entries: deleteEntryFromTree(prev.entries, entry.id),
          }),
          {
            action: 'removed',
            targetTitle: entry.title,
          }
        );
      },
    });
  };

  const handleQuickUpdateAmount = (
    id: string,
    field: 'planned' | 'actual',
    value: number
  ) => {
    mutateWorkspace((prev) => ({
      ...prev,
      entries: updateEntryInTree(prev.entries, id, {
        [field]: value,
        updatedAt: new Date().toISOString(),
        updatedBy: activeMember.name,
      }),
    }));
  };

  const handleUpdateSettings = (patch: {
    title: string;
    weddingDate: string;
    currency: CurrencyCode;
    members: FamilyMember[];
  }) => {
    mutateWorkspace((prev) => ({
      ...prev,
      ...patch,
    }));
  };

  const handleCreateGuestTag = (newTag: string) => {
    const trimmed = newTag.trim();
    if (!trimmed) return;
    mutateWorkspace((prev) => {
      const existing = prev.guestTags || [];
      if (existing.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
        return prev;
      }
      return { ...prev, guestTags: [...existing, trimmed] };
    });
  };

  const mergeGuestTags = (existing: string[] = [], incoming: string[] = []) => {
    const seen = new Map<string, string>();
    [...existing, ...incoming].forEach((t) => {
      const trimmed = t.trim();
      const key = trimmed.toLowerCase();
      if (key && !seen.has(key)) seen.set(key, trimmed);
    });
    return Array.from(seen.values());
  };

  const handleSaveInvite = (data: {
    title: string;
    titleDevanagari: string;
    category: GuestCategory;
    rsvp: RsvpStatus;
    ownerId: string;
    city: string;
    phone: string;
    notes: string;
    tags: string[];
  }) => {
    const now = new Date().toISOString();
    if (inviteModal.mode === 'create') {
      const newInvite: GuestInvite = {
        id: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: data.title,
        titleDevanagari: data.titleDevanagari || undefined,
        category: data.category,
        rsvp: data.rsvp,
        ownerId: data.ownerId,
        city: data.city || undefined,
        phone: data.phone || undefined,
        notes: data.notes || undefined,
        tags: data.tags,
        members: [],
        updatedAt: now,
        updatedBy: activeMember.name,
      };
      mutateWorkspace(
        (prev) => ({
          ...prev,
          guests: [...(prev.guests || []), newInvite],
          guestTags: mergeGuestTags(prev.guestTags, data.tags),
        }),
        { action: 'added guest invite', targetTitle: data.title }
      );
    } else if (inviteModal.invite) {
      const targetId = inviteModal.invite.id;
      mutateWorkspace(
        (prev) => ({
          ...prev,
          guests: (prev.guests || []).map((inv) =>
            inv.id === targetId
              ? {
                  ...inv,
                  title: data.title,
                  titleDevanagari: data.titleDevanagari || undefined,
                  category: data.category,
                  rsvp: data.rsvp,
                  ownerId: data.ownerId,
                  city: data.city || undefined,
                  phone: data.phone || undefined,
                  notes: data.notes || undefined,
                  tags: data.tags,
                  updatedAt: now,
                  updatedBy: activeMember.name,
                }
              : inv
          ),
          guestTags: mergeGuestTags(prev.guestTags, data.tags),
        }),
        { action: 'updated guest invite', targetTitle: data.title }
      );
    }
  };

  const handleMoveInviteCategory = (
    invite: GuestInvite,
    targetCategory: GuestCategory
  ) => {
    if (getInviteCategory(invite) === targetCategory) return;
    const now = new Date().toISOString();
    const targetLabel = getGuestCategoryLabel(targetCategory);
    mutateWorkspace(
      (prev) => ({
        ...prev,
        guests: (prev.guests || []).map((inv) =>
          inv.id === invite.id
            ? {
                ...inv,
                category: targetCategory,
                updatedAt: now,
                updatedBy: activeMember.name,
              }
            : inv
        ),
      }),
      {
        action: `shifted invite to ${targetLabel}:`,
        targetTitle: invite.title,
      }
    );
  };

  const handleDeleteInvite = (invite: GuestInvite) => {
    const msg =
      invite.members.length > 0
        ? `Delete invite "${invite.title}" and all ${invite.members.length} nested members? This cannot be undone.`
        : `Delete invite "${invite.title}"? This cannot be undone.`;
    setConfirmModal({
      isOpen: true,
      title: 'Delete Guest Invite',
      message: msg,
      confirmButtonLabel: 'Delete Invite',
      tone: 'danger',
      onConfirm: () => {
        mutateWorkspace(
          (prev) => ({
            ...prev,
            guests: (prev.guests || []).filter((i) => i.id !== invite.id),
          }),
          { action: 'removed invite', targetTitle: invite.title }
        );
      },
    });
  };

  const handleSaveGuestMember = (data: {
    name: string;
    nameDevanagari: string;
    relation: string;
    rsvp: RsvpStatus;
    tags: string[];
  }) => {
    const invite = guestMemberModal.invite;
    if (!invite) return;
    const now = new Date().toISOString();

    if (guestMemberModal.mode === 'create') {
      const newMember: GuestMember = {
        id: `gm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: data.name,
        nameDevanagari: data.nameDevanagari || undefined,
        relation: data.relation || undefined,
        rsvp: data.rsvp,
        tags: data.tags,
      };
      mutateWorkspace(
        (prev) => ({
          ...prev,
          guests: (prev.guests || []).map((inv) =>
            inv.id === invite.id
              ? {
                  ...inv,
                  members: [...inv.members, newMember],
                  updatedAt: now,
                  updatedBy: activeMember.name,
                }
              : inv
          ),
          guestTags: mergeGuestTags(prev.guestTags, data.tags),
        }),
        {
          action: `added guest "${data.name}" to`,
          targetTitle: invite.title,
        }
      );
    } else if (guestMemberModal.member) {
      const targetMemberId = guestMemberModal.member.id;
      mutateWorkspace(
        (prev) => ({
          ...prev,
          guests: (prev.guests || []).map((inv) =>
            inv.id === invite.id
              ? {
                  ...inv,
                  members: inv.members.map((m) =>
                    m.id === targetMemberId
                      ? {
                          ...m,
                          name: data.name,
                          nameDevanagari: data.nameDevanagari || undefined,
                          relation: data.relation || undefined,
                          rsvp: data.rsvp,
                          tags: data.tags,
                        }
                      : m
                  ),
                  updatedAt: now,
                  updatedBy: activeMember.name,
                }
              : inv
          ),
          guestTags: mergeGuestTags(prev.guestTags, data.tags),
        }),
        {
          action: `updated guest "${data.name}" in`,
          targetTitle: invite.title,
        }
      );
    }
  };

  const handleDeleteGuestMember = (invite: GuestInvite, member: GuestMember) => {
    setConfirmModal({
      isOpen: true,
      title: 'Remove Guest Member',
      message: `Remove "${member.name}" from "${invite.title}"? This cannot be undone.`,
      confirmButtonLabel: 'Remove Member',
      tone: 'danger',
      onConfirm: () => {
        mutateWorkspace(
          (prev) => ({
            ...prev,
            guests: (prev.guests || []).map((inv) =>
              inv.id === invite.id
                ? {
                    ...inv,
                    members: inv.members.filter((m) => m.id !== member.id),
                    updatedAt: new Date().toISOString(),
                    updatedBy: activeMember.name,
                  }
                : inv
            ),
          }),
          {
            action: `removed guest "${member.name}" from`,
            targetTitle: invite.title,
          }
        );
      },
    });
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(workspace, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wedding-budget-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as BudgetWorkspace;
        if (parsed && Array.isArray(parsed.entries) && Array.isArray(parsed.members)) {
          setWorkspace(parsed);
          setExpandedIds(new Set(parsed.entries.map((e) => e.id)));
        } else {
          alert('Invalid wedding budget JSON file.');
        }
      } catch {
        alert('Could not parse JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const handleExportBudgetExcel = () =>
    exportBudgetExcel(computedEntries, workspace.members);

  const handleExportGuestExcel = () =>
    exportGuestListExcel(guests, workspace.members);

  const handleExportFullExcel = () =>
    exportFullWorkbookExcel(computedEntries, guests, workspace.members);

  if (supabaseEnv && !familyPasscode) {
    return (
      <PasscodeGate
        onUnlock={async (code) => {
          try {
            const client = createCloudClient(supabaseEnv);
            await fetchCloudWorkspace(client, code);
            saveFamilyPasscode(code);
            setFamilyPasscode(code);
            return null;
          } catch (err) {
            const msg =
              err instanceof Error
                ? err.message
                : typeof err === 'object' && err !== null && 'message' in err
                  ? String((err as { message: unknown }).message)
                  : 'Incorrect family passcode';
            return msg;
          }
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-[#FAF7F2]/90 backdrop-blur-md border-b border-stone-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-800 text-white flex items-center justify-center shadow-xs">
              <Heart className="w-5 h-5 fill-rose-200 text-rose-100" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-stone-900 leading-tight">
                {workspace.title}
              </h1>
              <div className="flex items-center gap-2 text-xs text-stone-500">
                <span>Wedding & Guest Tracker</span>
                <span>•</span>
                <span
                  className={`inline-flex items-center gap-1 font-medium ${
                    syncStatus === 'synced'
                      ? 'text-emerald-700'
                      : syncStatus === 'error'
                        ? 'text-rose-600'
                        : 'text-stone-500'
                  }`}
                >
                  <Cloud className="w-3 h-3" />
                  {syncStatus === 'synced'
                    ? isSyncingNow
                      ? 'Syncing...'
                      : '4-User Live Sync'
                    : syncStatus === 'connecting'
                      ? 'Connecting...'
                      : syncStatus === 'error'
                        ? 'Sync Error'
                        : 'Local Mode'}
                </span>
              </div>
            </div>
          </div>

          {/* Right Controls: Active User + Settings */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
            <div className="flex items-center gap-1.5 bg-white border border-stone-200/90 rounded-xl px-2.5 py-2 sm:py-1.5 shadow-2xs min-w-0 flex-1 sm:flex-initial">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: activeMember.color }}
              />
              <span className="text-[11px] text-stone-400 hidden sm:inline">
                Acting as:
              </span>
              <select
                value={activeMember.id}
                onChange={(e) => setActiveMemberId(e.target.value)}
                className="text-base sm:text-xs font-semibold text-stone-800 bg-transparent focus:outline-none cursor-pointer truncate w-full sm:w-auto"
                title="Switch which of the 4 family members you are"
              >
                {workspace.members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.role})
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setIsSettingsOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 rounded-xl text-xs font-semibold bg-white border border-stone-200/90 text-stone-700 hover:bg-stone-100 shadow-2xs cursor-pointer shrink-0"
            >
              <Settings2 className="w-4 h-4" />
              <span>Team & Sync</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-2 sm:px-6 flex items-center gap-1 overflow-x-auto">
          {(
            [
              {
                id: 'dashboard',
                label: 'Dashboard',
                icon: LayoutDashboard,
              },
              {
                id: 'ledger',
                label: 'Nested Budget',
                icon: FolderTree,
              },
              {
                id: 'comparison',
                label: 'Planned vs. Actual',
                icon: Scale,
              },
              {
                id: 'guests',
                label: 'Guest List',
                icon: Users,
              },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 flex-1 sm:flex-initial px-3 sm:px-4 py-3 sm:py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-rose-800 text-rose-900'
                    : 'border-transparent text-stone-500 hover:text-stone-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {syncNotice && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 shadow-2xs">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p className="flex-1 leading-snug">{syncNotice}</p>
            <button
              type="button"
              onClick={() => setSyncNotice(null)}
              aria-label="Dismiss notice"
              className="p-0.5 rounded-md text-amber-700 hover:bg-amber-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <DashboardView
            computedEntries={computedEntries}
            members={workspace.members}
            currency={workspace.currency}
            weddingDate={workspace.weddingDate}
            activityLog={workspace.activityLog}
            onNavigateToLedger={(groupId) => {
              if (groupId) {
                setExpandedIds((prev) => new Set(prev).add(groupId));
              }
              setActiveTab('ledger');
            }}
            onNavigateToComparison={() => setActiveTab('comparison')}
          />
        )}

        {activeTab === 'ledger' && (
          <BudgetTreeView
            computedEntries={computedEntries}
            members={workspace.members}
            currency={workspace.currency}
            expandedIds={expandedIds}
            onToggleExpand={handleToggleExpand}
            onExpandAll={handleExpandAll}
            onCollapseAll={handleCollapseAll}
            onAddGroup={() =>
              setEntryModal({
                isOpen: true,
                mode: 'create',
                parentId: null,
              })
            }
            onAddChild={(parent) =>
              setEntryModal({
                isOpen: true,
                mode: 'create',
                parentId: parent.id,
                parentTitle: parent.title,
              })
            }
            onEditEntry={(entry) =>
              setEntryModal({
                isOpen: true,
                mode: 'edit',
                parentId: null,
                entry,
              })
            }
            onDeleteEntry={handleDeleteEntry}
            onExportExcel={handleExportBudgetExcel}
          />
        )}

        {activeTab === 'comparison' && (
          <ComparisonView
            computedEntries={computedEntries}
            currency={workspace.currency}
            expandedIds={expandedIds}
            onToggleExpand={handleToggleExpand}
            onQuickUpdateAmount={handleQuickUpdateAmount}
          />
        )}

        {activeTab === 'guests' && (
          <GuestListView
            invites={guests}
            members={workspace.members}
            availableTags={availableGuestTags}
            onAddInvite={(defaultCategory = 'others') =>
              setInviteModal({
                isOpen: true,
                mode: 'create',
                invite: null,
                defaultCategory,
              })
            }
            onEditInvite={(invite) =>
              setInviteModal({ isOpen: true, mode: 'edit', invite })
            }
            onMoveInviteCategory={handleMoveInviteCategory}
            onDeleteInvite={handleDeleteInvite}
            onAddGuestMember={(invite) =>
              setGuestMemberModal({
                isOpen: true,
                mode: 'create',
                invite,
                member: null,
              })
            }
            onEditGuestMember={(invite, member) =>
              setGuestMemberModal({
                isOpen: true,
                mode: 'edit',
                invite,
                member,
              })
            }
            onDeleteGuestMember={handleDeleteGuestMember}
            onExportExcel={handleExportGuestExcel}
          />
        )}
      </main>

      {/* Modals */}
      <EntryModal
        isOpen={entryModal.isOpen}
        mode={entryModal.mode}
        parentTitle={entryModal.parentTitle}
        initialEntry={entryModal.entry}
        hasChildren={entryModal.entry?.hasChildren}
        members={workspace.members}
        activeMemberId={activeMemberId}
        currency={workspace.currency}
        onClose={() => setEntryModal((prev) => ({ ...prev, isOpen: false }))}
        onSave={handleSaveEntryModal}
      />

      <GuestInviteModal
        isOpen={inviteModal.isOpen}
        mode={inviteModal.mode}
        initialInvite={inviteModal.invite}
        defaultCategory={inviteModal.defaultCategory}
        members={workspace.members}
        activeMemberId={activeMemberId}
        availableTags={availableGuestTags}
        onCreateTag={handleCreateGuestTag}
        onClose={() => setInviteModal((prev) => ({ ...prev, isOpen: false }))}
        onSave={handleSaveInvite}
      />

      <GuestMemberModal
        isOpen={guestMemberModal.isOpen}
        mode={guestMemberModal.mode}
        inviteTitle={guestMemberModal.invite?.title || ''}
        initialMember={guestMemberModal.member}
        availableTags={availableGuestTags}
        onCreateTag={handleCreateGuestTag}
        onClose={() =>
          setGuestMemberModal((prev) => ({ ...prev, isOpen: false }))
        }
        onSave={handleSaveGuestMember}
      />

      <TeamAndSyncModal
        isOpen={isSettingsOpen}
        workspace={workspace}
        syncStatus={syncStatus}
        syncError={syncError}
        onClose={() => setIsSettingsOpen(false)}
        onUpdateSettings={handleUpdateSettings}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onExportFullExcel={handleExportFullExcel}
        onExportBudgetExcel={handleExportBudgetExcel}
        onExportGuestExcel={handleExportGuestExcel}
        onLockPasscode={
          supabaseEnv
            ? () => {
                clearFamilyPasscode();
                setFamilyPasscode(null);
                setIsSettingsOpen(false);
              }
            : undefined
        }
        onLoadSample={() => {
          setConfirmModal({
            isOpen: true,
            title: 'Reset to Sample Data',
            message:
              'Replace all current budget entries and guest list data with the sample wedding budget? Any unsaved changes will be lost.',
            confirmButtonLabel: 'Reset to Sample',
            tone: 'warning',
            onConfirm: () => {
              setWorkspace(DEFAULT_WORKSPACE);
              setExpandedIds(
                new Set(DEFAULT_WORKSPACE.entries.map((e) => e.id))
              );
              setIsSettingsOpen(false);
            },
          });
        }}
        onStartFresh={() => {
          setConfirmModal({
            isOpen: true,
            title: 'Reset & Clear All Data',
            message:
              'Clear all budget entries and guest list data and start with an empty budget? This cannot be undone.',
            confirmButtonLabel: 'Clear All Data',
            tone: 'danger',
            onConfirm: () => {
              setWorkspace(EMPTY_WORKSPACE);
              setExpandedIds(new Set(EMPTY_WORKSPACE.entries.map((e) => e.id)));
              setIsSettingsOpen(false);
            },
          });
        }}
      />

      <ConfirmActionModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmButtonLabel={confirmModal.confirmButtonLabel}
        tone={confirmModal.tone}
        onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmModal.onConfirm}
      />
    </div>
  );
}

export default App;
