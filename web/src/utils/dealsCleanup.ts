export const OPPORTUNITY_LOCAL_STORAGE_PREFIX = 'auvryn_opportunities_v1:';
export const OPPORTUNITY_CLEANUP_FLAG_KEY = 'auvryn_opportunities_cleanup_v1';

const LEGACY_TITLE_HASHES = new Set<string>([
  'f95ab015',
  '14050f11',
  'bbec4aaa',
  '6c6f12e7',
  '02d6b09f',
  'be0bada7',
  'b3efb499',
  'ad162673',
  '65d9e964',
  '443e49d0',
]);

const LEGACY_CLIENT_HASHES = new Set<string>([
  '16d3cfc8',
  'bfe2dd96',
  'a4efb1e8',
  'c12a5706',
  '73385964',
  '8a9445c5',
  '0376ba61',
]);

const LEGACY_EXACT_STORAGE_KEYS = new Set<string>([
  'deals',
  'initialDeals',
  'mockDeals',
  'sampleDeals',
  'seedDeals',
  'sampleData',
  'opportunities',
  'pipeline_deals',
  'sales_deals',
  'auvryn_deals',
  'auvryn_opportunities',
  'coreflow_deals',
]);

const PROTECTED_KEY_PATTERN =
  /supabase|sb-|auth|token|theme|logo|tagline|crypto|invite|tour|reload|cleanup_v1/i;
const RELEVANT_KEY_PATTERN =
  /deal|opportun|pipeline|sales_?record|react.?query|tanstack/i;
const INDEXED_DB_NAME_PATTERN =
  /^(deals|opportunities|pipeline|sales_pipeline|auvryn_deals|coreflow_deals)/i;

function fnv1aNormalized(value: string): string {
  let hash = 0x811c9dc5;
  const normalized = value.trim().toLowerCase();
  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function readStringField(obj: Record<string, unknown>, key: string): string {
  const val = obj[key];
  return typeof val === 'string' ? val : '';
}

export function isLegacyMockDealRecord(candidate: unknown): boolean {
  const obj = asRecord(candidate);
  if (!obj) return false;

  const id = readStringField(obj, 'id');
  if (id.startsWith('seed-')) return true;

  const name = readStringField(obj, 'name') || readStringField(obj, 'title');
  if (name && LEGACY_TITLE_HASHES.has(fnv1aNormalized(name))) {
    return true;
  }

  const meta = asRecord(obj.metadata);
  const client =
    readStringField(obj, 'client') ||
    readStringField(obj, 'company') ||
    (meta ? readStringField(meta, 'client') || readStringField(meta, 'company') : '');

  if (client && LEGACY_CLIENT_HASHES.has(fnv1aNormalized(client))) {
    return true;
  }

  return false;
}

function cleanArrayPayload(items: unknown[]): { cleaned: unknown[]; changed: boolean } {
  let changed = false;
  const cleaned = items.filter((item) => {
    if (isLegacyMockDealRecord(item)) {
      changed = true;
      return false;
    }
    return true;
  });
  return { cleaned, changed };
}

function cleanParsedPayload(parsed: unknown): { next: unknown; changed: boolean; isEmpty: boolean } {
  if (Array.isArray(parsed)) {
    const { cleaned, changed } = cleanArrayPayload(parsed);
    return { next: cleaned, changed, isEmpty: cleaned.length === 0 };
  }

  const obj = asRecord(parsed);
  if (!obj) {
    return { next: parsed, changed: false, isEmpty: false };
  }

  // Handle wrapped array structures (including persisted React Query caches)
  let changed = false;
  const clone: Record<string, unknown> = { ...obj };

  for (const key of Object.keys(clone)) {
    const val = clone[key];
    if (Array.isArray(val)) {
      const arrayRes = cleanArrayPayload(val);
      if (arrayRes.changed) {
        clone[key] = arrayRes.cleaned;
        changed = true;
      }
    } else if (asRecord(val)) {
      const nestedRes = cleanParsedPayload(val);
      if (nestedRes.changed) {
        clone[key] = nestedRes.next;
        changed = true;
      }
    }
  }

  const queries = clone.queries;
  const clientState = asRecord(clone.clientState);
  if (clientState && Array.isArray(clientState.queries)) {
    const nextQueries = clientState.queries.map((q) => {
      const queryObj = asRecord(q);
      if (!queryObj) return q;
      const stateObj = asRecord(queryObj.state);
      if (!stateObj || !Array.isArray(stateObj.data)) return q;
      const arrayRes = cleanArrayPayload(stateObj.data);
      if (!arrayRes.changed) return q;
      changed = true;
      return {
        ...queryObj,
        state: {
          ...stateObj,
          data: arrayRes.cleaned,
        },
      };
    });
    if (changed) {
      clone.clientState = { ...clientState, queries: nextQueries };
    }
  } else if (Array.isArray(queries)) {
    const nextQueries = queries.map((q) => {
      const queryObj = asRecord(q);
      if (!queryObj) return q;
      const stateObj = asRecord(queryObj.state);
      if (!stateObj || !Array.isArray(stateObj.data)) return q;
      const arrayRes = cleanArrayPayload(stateObj.data);
      if (!arrayRes.changed) return q;
      changed = true;
      return {
        ...queryObj,
        state: {
          ...stateObj,
          data: arrayRes.cleaned,
        },
      };
    });
    if (changed) {
      clone.queries = nextQueries;
    }
  }

  return { next: clone, changed, isEmpty: false };
}

function scrubWebStorage(storage: Storage): void {
  const keysToInspect: string[] = [];
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (!key) continue;
    if (PROTECTED_KEY_PATTERN.test(key)) continue;
    if (LEGACY_EXACT_STORAGE_KEYS.has(key) || RELEVANT_KEY_PATTERN.test(key)) {
      keysToInspect.push(key);
    }
  }

  for (const key of keysToInspect) {
    try {
      const raw = storage.getItem(key);
      if (!raw) {
        if (LEGACY_EXACT_STORAGE_KEYS.has(key)) storage.removeItem(key);
        continue;
      }

      const parsed: unknown = JSON.parse(raw);
      const { next, changed, isEmpty } = cleanParsedPayload(parsed);

      if (LEGACY_EXACT_STORAGE_KEYS.has(key) && (changed || isEmpty)) {
        storage.removeItem(key);
      } else if (changed) {
        if (isEmpty && key.startsWith(OPPORTUNITY_LOCAL_STORAGE_PREFIX)) {
          storage.removeItem(key);
        } else {
          storage.setItem(key, JSON.stringify(next));
        }
      }
    } catch {
      if (LEGACY_EXACT_STORAGE_KEYS.has(key)) {
        storage.removeItem(key);
      }
    }
  }
}

async function scrubLegacyIndexedDb(): Promise<void> {
  if (typeof indexedDB === 'undefined' || typeof indexedDB.databases !== 'function') {
    return;
  }

  try {
    const dbs = await indexedDB.databases();
    for (const dbInfo of dbs) {
      const dbName = dbInfo.name;
      if (!dbName || !INDEXED_DB_NAME_PATTERN.test(dbName)) continue;

      await new Promise<void>((resolve) => {
        try {
          const request = indexedDB.open(dbName);
          request.onerror = () => resolve();
          request.onsuccess = () => {
            const db = request.result;
            const storeNames = Array.from(db.objectStoreNames);
            if (storeNames.length === 0) {
              db.close();
              resolve();
              return;
            }

            try {
              const tx = db.transaction(storeNames, 'readwrite');
              tx.oncomplete = () => {
                db.close();
                resolve();
              };
              tx.onerror = () => {
                db.close();
                resolve();
              };

              for (const storeName of storeNames) {
                const store = tx.objectStore(storeName);
                const cursorReq = store.openCursor();
                cursorReq.onsuccess = () => {
                  const cursor = cursorReq.result;
                  if (!cursor) return;
                  const val: unknown = cursor.value;
                  if (isLegacyMockDealRecord(val)) {
                    cursor.delete();
                  } else if (Array.isArray(val)) {
                    const { cleaned, changed } = cleanArrayPayload(val);
                    if (changed) {
                      cursor.update(cleaned);
                    }
                  }
                  cursor.continue();
                };
              }
            } catch {
              db.close();
              resolve();
            }
          };
        } catch {
          resolve();
        }
      });
    }
  } catch {
    // Ignore environments where indexedDB enumeration is blocked
  }
}

let inMemoryCleanupRan = false;

export function runOneTimeDealsCleanup(): void {
  if (inMemoryCleanupRan || typeof window === 'undefined') return;
  inMemoryCleanupRan = true;

  try {
    if (window.localStorage.getItem(OPPORTUNITY_CLEANUP_FLAG_KEY) === '1') {
      return;
    }

    scrubWebStorage(window.localStorage);
    scrubWebStorage(window.sessionStorage);
    void scrubLegacyIndexedDb();
    window.localStorage.setItem(OPPORTUNITY_CLEANUP_FLAG_KEY, '1');
  } catch {
    // Storage access can throw in restricted browser contexts; fail safely
  }
}

