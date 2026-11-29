import type { ReactNode } from 'react';

interface SectionSkeletonProps {
  variant?: 'board' | 'cards' | 'table';
  count?: number;
  headerAction?: ReactNode;
}

export function SectionSkeleton({
  variant = 'cards',
  count = 4,
  headerAction,
}: SectionSkeletonProps) {
  const placeholders = Array.from({ length: count }, (_, idx) => `skel-${variant}-${idx + 1}`);

  return (
    <div className="space-y-4 animate-fade-in" aria-busy="true" aria-live="polite">
      {headerAction && <div className="flex justify-end">{headerAction}</div>}

      {variant === 'board' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          {placeholders.map((key) => (
            <div
              key={key}
              className="bg-surface-1 border border-border-subtle rounded-xl p-3 space-y-3 shadow-xs animate-pulse"
            >
              <div className="flex items-center justify-between">
                <div className="h-3.5 w-20 bg-surface-3 rounded" />
                <div className="h-4 w-6 bg-surface-3 rounded-full" />
              </div>
              <div className="h-3 w-24 bg-surface-2 rounded" />
              <div className="h-20 w-full bg-surface-2 rounded-lg border border-border-subtle" />
              <div className="h-20 w-full bg-surface-2 rounded-lg border border-border-subtle" />
            </div>
          ))}
        </div>
      )}

      {variant === 'cards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {placeholders.map((key) => (
            <div
              key={key}
              className="bg-surface-1 border border-border-subtle rounded-xl p-5 space-y-3 shadow-xs animate-pulse"
            >
              <div className="flex justify-between items-center">
                <div className="h-4 w-44 bg-surface-3 rounded" />
                <div className="h-5 w-16 bg-surface-3 rounded-full" />
              </div>
              <div className="h-2 w-full bg-surface-2 rounded-full" />
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="h-8 bg-surface-2 rounded-lg" />
                <div className="h-8 bg-surface-2 rounded-lg" />
                <div className="h-8 bg-surface-2 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      )}

      {variant === 'table' && (
        <div className="bg-surface-1 border border-border-subtle rounded-xl overflow-hidden shadow-xs animate-pulse">
          <div className="h-10 bg-surface-2 border-b border-border-subtle" />
          <div className="divide-y divide-border-subtle">
            {placeholders.map((key) => (
              <div key={key} className="px-4 py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-surface-3 shrink-0" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-32 bg-surface-3 rounded" />
                    <div className="h-2.5 w-24 bg-surface-2 rounded" />
                  </div>
                </div>
                <div className="h-3 w-28 bg-surface-2 rounded hidden sm:block" />
                <div className="h-3 w-24 bg-surface-2 rounded hidden md:block" />
                <div className="h-5 w-16 bg-surface-3 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

