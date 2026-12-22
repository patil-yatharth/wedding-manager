import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { BudgetWorkspace, SupabaseConfig } from '../types/budget';

const WORKSPACE_KEY = 'vivah_ledger_workspace_v1';
const MEMBER_KEY = 'vivah_ledger_active_member_v1';
const PASSCODE_KEY = 'saumya_family_passcode_v1';

export function loadLocalWorkspace(): BudgetWorkspace | null {
  try {
    const raw = localStorage.getItem(WORKSPACE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as BudgetWorkspace;
  } catch {
    return null;
  }
}

export function saveLocalWorkspace(workspace: BudgetWorkspace): void {
  try {
    localStorage.setItem(WORKSPACE_KEY, JSON.stringify(workspace));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadActiveMemberId(): string | null {
  try {
    return localStorage.getItem(MEMBER_KEY);
  } catch {
    return null;
  }
}

export function saveActiveMemberId(memberId: string): void {
  try {
    localStorage.setItem(MEMBER_KEY, memberId);
  } catch {
    // Ignore
  }
}

export function loadFamilyPasscode(): string | null {
  try {
    const val = localStorage.getItem(PASSCODE_KEY)?.trim();
    return val || null;
  } catch {
    return null;
  }
}

export function saveFamilyPasscode(passcode: string): void {
  try {
    localStorage.setItem(PASSCODE_KEY, passcode.trim());
  } catch {
    // Ignore
  }
}

export function clearFamilyPasscode(): void {
  try {
    localStorage.removeItem(PASSCODE_KEY);
  } catch {
    // Ignore
  }
}

export function loadSupabaseEnv(): { url: string; anonKey: string } | null {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

  if (envUrl && envKey) {
    return { url: envUrl, anonKey: envKey };
  }
  return null;
}

export function createCloudClient(
  config: Pick<SupabaseConfig, 'url' | 'anonKey'>
): SupabaseClient {
  return createClient(config.url, config.anonKey);
}

export interface CloudRoomMeta {
  version: number;
  updatedAt: string | null;
}

export interface CloudRoomSnapshot {
  workspace: BudgetWorkspace;
  version: number | null;
  updatedAt: string | null;
}

export class VersionConflictError extends Error {
  constructor(message = 'Another family member saved newer changes.') {
    super(message);
    this.name = 'VersionConflictError';
  }
}

export async function fetchCloudMeta(
  client: SupabaseClient,
  roomCode: string
): Promise<CloudRoomMeta | null> {
  const { data, error } = await client.rpc('get_wedding_room_meta', {
    p_room_code: roomCode,
  });

  if (error) throw error;
  if (!data || typeof data !== 'object') return null;

  const meta = data as { version?: unknown; updated_at?: unknown };
  if (typeof meta.version !== 'number') return null;

  return {
    version: meta.version,
    updatedAt: typeof meta.updated_at === 'string' ? meta.updated_at : null,
  };
}

export async function fetchCloudWorkspace(
  client: SupabaseClient,
  roomCode: string
): Promise<CloudRoomSnapshot | null> {
  const { data, error } = await client.rpc('get_wedding_room', {
    p_room_code: roomCode,
  });

  if (error) throw error;
  if (!data) return null;

  // Versioned envelope: { data, version, updated_at }
  if (
    typeof data === 'object' &&
    'data' in data &&
    'version' in data &&
    typeof (data as { version?: unknown }).version === 'number'
  ) {
    const envelope = data as {
      data: BudgetWorkspace;
      version: number;
      updated_at?: string | null;
    };
    return {
      workspace: envelope.data,
      version: envelope.version,
      updatedAt:
        typeof envelope.updated_at === 'string' ? envelope.updated_at : null,
    };
  }

  // Fallback for legacy unversioned get_wedding_room response
  return {
    workspace: data as BudgetWorkspace,
    version: null,
    updatedAt: null,
  };
}

export async function pushCloudWorkspace(
  client: SupabaseClient,
  roomCode: string,
  workspace: BudgetWorkspace,
  expectedVersion?: number | null
): Promise<CloudRoomMeta | null> {
  const params: {
    p_room_code: string;
    p_data: BudgetWorkspace;
    p_expected_version?: number;
  } = {
    p_room_code: roomCode,
    p_data: workspace,
  };
  if (typeof expectedVersion === 'number') {
    params.p_expected_version = expectedVersion;
  }

  const { data, error } = await client.rpc('save_wedding_room', params);
  if (error) {
    const msg = error.message || '';
    if (msg.toUpperCase().includes('VERSION_CONFLICT')) {
      throw new VersionConflictError(msg);
    }
    throw error;
  }

  if (data && typeof data === 'object' && 'version' in data) {
    const meta = data as { version?: unknown; updated_at?: unknown };
    if (typeof meta.version === 'number') {
      return {
        version: meta.version,
        updatedAt: typeof meta.updated_at === 'string' ? meta.updated_at : null,
      };
    }
  }

  return null;
}
