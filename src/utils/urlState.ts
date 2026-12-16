import type { CollectionMethodId } from '../types/blueprint';

export const RECENT_DEVICES_STORAGE_KEY = 'infrablueprint_recent_devices_v1';
export const MAX_RECENT_DEVICES = 5;

export type AppStage =
  | 'wizard'
  | 'blueprint'
  | 'catalog'
  | 'validate'
  | 'new-device';

export type AppPageId =
  | 'requirements'
  | 'scope'
  | 'report'
  | 'raw'
  | 'architecture'
  | 'scripts'
  | 'validate';

const VALID_STAGES = new Set<AppStage>([
  'wizard',
  'blueprint',
  'catalog',
  'validate',
  'new-device',
]);

const VALID_PAGES = new Set<AppPageId>([
  'requirements',
  'scope',
  'report',
  'raw',
  'architecture',
  'scripts',
  'validate',
]);

export interface ParsedAppHashState {
  stage: AppStage;
  deviceId?: string;
  tierId?: string;
  versionId?: string;
  method?: CollectionMethodId;
  tab?: AppPageId;
  sheet?: string;
}

/**
 * Safely reads up to MAX_RECENT_DEVICES blueprint IDs from localStorage.
 * Stores ONLY blueprint device IDs — never client file contents or filenames.
 */
export function readRecentDevices(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_DEVICES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of parsed) {
      if (typeof item !== 'string') continue;
      const trimmed = item.trim();
      if (!trimmed || seen.has(trimmed)) continue;
      seen.add(trimmed);
      out.push(trimmed);
      if (out.length >= MAX_RECENT_DEVICES) break;
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * Prepends a blueprint deviceId to recent devices (deduplicated, capped to MAX_RECENT_DEVICES).
 */
export function recordRecentDevice(deviceId: string): string[] {
  const trimmed = deviceId.trim();
  if (!trimmed) return readRecentDevices();
  const prev = readRecentDevices();
  const next = [trimmed, ...prev.filter((id) => id !== trimmed)].slice(
    0,
    MAX_RECENT_DEVICES,
  );
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        RECENT_DEVICES_STORAGE_KEY,
        JSON.stringify(next),
      );
    } catch {
      // ignore storage quota / private mode restrictions
    }
  }
  return next;
}

export function parseAppHashState(hash: string): ParsedAppHashState | null {
  if (!hash) return null;
  const raw = hash.replace(/^#\/?\??/, '').trim();
  if (!raw || !raw.includes('=')) return null;
  const params = new URLSearchParams(raw);
  const stageParam = params.get('stage') as AppStage | null;
  if (!stageParam || !VALID_STAGES.has(stageParam)) return null;

  if (stageParam !== 'blueprint') {
    return { stage: stageParam };
  }

  const rawTab = params.get('tab');
  const normalizedTab =
    rawTab === 'commands' || rawTab === 'api-scope' ? 'scope' : rawTab;
  const tab =
    normalizedTab && VALID_PAGES.has(normalizedTab as AppPageId)
      ? (normalizedTab as AppPageId)
      : undefined;

  return {
    stage: 'blueprint',
    deviceId: params.get('device') || undefined,
    tierId: params.get('tier') || undefined,
    versionId: params.get('version') || undefined,
    method: (params.get('method') as CollectionMethodId | null) || undefined,
    tab,
    sheet: params.get('sheet') || undefined,
  };
}

export function buildAppHash(params: {
  stage: AppStage;
  deviceId?: string;
  tierId?: string;
  versionId?: string;
  method?: CollectionMethodId;
  tab?: AppPageId;
  sheet?: string;
}): string {
  const sp = new URLSearchParams();
  sp.set('stage', params.stage);
  if (params.stage === 'blueprint') {
    if (params.deviceId) sp.set('device', params.deviceId);
    if (params.tierId) sp.set('tier', params.tierId);
    if (params.versionId) sp.set('version', params.versionId);
    if (params.method) sp.set('method', params.method);
    if (params.tab) sp.set('tab', params.tab);
    if (params.tab === 'report' && params.sheet) {
      sp.set('sheet', params.sheet);
    }
  }
  return `#${sp.toString()}`;
}
