const clearedSeedScopes = new Set<string>();

export function isSeedScopeCleared(scopeKey: string): boolean {
  return clearedSeedScopes.has(scopeKey);
}

export function markSeedScopeCleared(scopeKey: string): void {
  clearedSeedScopes.add(scopeKey);
}

export function unmarkSeedScopeCleared(scopeKey: string): void {
  clearedSeedScopes.delete(scopeKey);
}

export function readMetaString(
  metadata: Record<string, unknown> | null | undefined,
  key: string,
  fallback = '',
): string {
  if (!metadata) return fallback;
  const val = metadata[key];
  return typeof val === 'string' && val.trim().length > 0 ? val : fallback;
}

export function readMetaNumber(
  metadata: Record<string, unknown> | null | undefined,
  key: string,
  fallback = 0,
): number {
  if (!metadata) return fallback;
  const val = metadata[key];
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const parsed = Number(val);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

