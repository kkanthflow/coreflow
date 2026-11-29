import { supabase } from './supabase';

/**
 * Fox companion state, kept in the existing `users.preferences` JSON column (the same column and
 * RLS-protected self-update path the settings screen already uses). No schema change.
 * A localStorage mirror keeps the state available instantly and when offline.
 */
export type TourStatus = 'not_started' | 'in_progress' | 'paused' | 'completed' | 'skipped';

export interface FoxPrefs {
  tourStatus: TourStatus;
  tourStep: number;
  /** reminder key → epoch ms until which it stays quiet; Infinity-like (9e15) means dismissed */
  reminderQuietUntil: Record<string, number>;
  /** The overview's getting-started checklist was hidden by the user. */
  setupHidden?: boolean;
}

const DEFAULTS: FoxPrefs = { tourStatus: 'not_started', tourStep: 0, reminderQuietUntil: {} };
const localKey = (userId: string) => `auvryn_fox_v2_${userId}`;
/** The previous tour stored only a completion flag; honour it so returning users aren't re-toured. */
const LEGACY_DONE_KEY = 'auvryn_fox_tour_v1_completed';

function readLocal(userId: string): FoxPrefs | null {
  try {
    const raw = localStorage.getItem(localKey(userId));
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
    if (localStorage.getItem(LEGACY_DONE_KEY)) return { ...DEFAULTS, tourStatus: 'completed' };
  } catch {
    /* storage unavailable */
  }
  return null;
}

function writeLocal(userId: string, prefs: FoxPrefs) {
  try {
    localStorage.setItem(localKey(userId), JSON.stringify(prefs));
  } catch {
    /* storage unavailable */
  }
}

/** Prunes expired quiet periods so the stored map stays small. */
function prune(map: Record<string, number>): Record<string, number> {
  const now = Date.now();
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(map)) if (v > now) out[k] = v;
  return out;
}

export async function loadFoxPrefs(userId: string): Promise<FoxPrefs> {
  const local = readLocal(userId);
  try {
    const { data, error } = await supabase.from('users').select('preferences').eq('id', userId).maybeSingle();
    if (error) throw error;
    const remote = (data?.preferences as Record<string, unknown> | null)?.fox as Partial<FoxPrefs> | undefined;
    if (remote) {
      const merged: FoxPrefs = {
        ...DEFAULTS,
        ...remote,
        reminderQuietUntil: prune({ ...(local?.reminderQuietUntil || {}), ...(remote.reminderQuietUntil || {}) }),
      };
      // A finished tour on any device counts as finished.
      if (local && (local.tourStatus === 'completed' || local.tourStatus === 'skipped')) merged.tourStatus = local.tourStatus;
      writeLocal(userId, merged);
      return merged;
    }
  } catch {
    /* fall back to the local copy */
  }
  return local || { ...DEFAULTS };
}

let pending: Promise<void> = Promise.resolve();

/** Merges `patch` into the stored prefs. Writes are serialised so rapid clicks can't interleave. */
export function saveFoxPrefs(userId: string, current: FoxPrefs, patch: Partial<FoxPrefs>): FoxPrefs {
  const next: FoxPrefs = { ...current, ...patch, reminderQuietUntil: prune({ ...current.reminderQuietUntil, ...(patch.reminderQuietUntil || {}) }) };
  writeLocal(userId, next);
  pending = pending.then(async () => {
    try {
      const { data } = await supabase.from('users').select('preferences').eq('id', userId).maybeSingle();
      const prefs = (data?.preferences as Record<string, unknown> | null) || {};
      await supabase.from('users').update({ preferences: { ...prefs, fox: next } }).eq('id', userId);
    } catch {
      /* local copy still holds the state */
    }
  });
  return next;
}

export const DISMISSED = 9e15;
