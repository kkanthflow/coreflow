import { ArrowRight, Calendar, RotateCcw, Tag, Trash2, User } from 'lucide-react';
import type { Release, ReleaseStatus } from '../../types/dashboard';
import { formatLastRun } from '../../utils/formatters';
import { ReleaseStepper } from './ReleaseStepper';

interface ReleaseCardProps {
  release: Release;
  onAdvance: (releaseId: string) => void;
  onRemove: (releaseId: string) => void;
}

const STATUS_BADGE_STYLES: Record<ReleaseStatus, string> = {
  Success: 'bg-success/10 text-success border-success/25',
  'In progress': 'bg-info/10 text-info border-info/25',
  Failed: 'bg-danger/10 text-danger border-danger/25',
};

export function ReleaseCard({
  release,
  onAdvance,
  onRemove,
}: ReleaseCardProps) {
  const canPromote =
    release.status === 'Failed' ||
    release.currentStage !== 'Production' ||
    release.status !== 'Success';

  return (
    <div className="bg-surface-1 border border-border-subtle hover:border-info/35 rounded-xl p-4 sm:p-5 shadow-xs space-y-3 transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums text-text-primary">
              <Tag className="w-3.5 h-3.5 text-info shrink-0" />
              <span>{release.versionTag}</span>
            </span>

            <span className="px-2 py-0.5 rounded text-2xs font-medium uppercase tracking-wide bg-surface-2 border border-border-subtle text-text-muted">
              {release.environment}
            </span>

            <span
              className={`px-2.5 py-0.5 rounded-full text-2xs font-semibold border ${STATUS_BADGE_STYLES[release.status]}`}
            >
              {release.status}
            </span>
          </div>

          {release.notes && (
            <p className="text-xs text-text-muted leading-relaxed">{release.notes}</p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start">
          {canPromote && (
            <button
              type="button"
              onClick={() => onAdvance(release.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-info/10 hover:bg-info/20 text-info border border-info/25 text-2xs font-semibold transition-colors cursor-pointer"
            >
              {release.status === 'Failed' ? (
                <>
                  <RotateCcw className="w-3 h-3" />
                  <span>Retry stage</span>
                </>
              ) : (
                <>
                  <span>Promote stage</span>
                  <ArrowRight className="w-3 h-3" />
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => onRemove(release.id)}
            aria-label={`Remove ${release.versionTag}`}
            className="p-1.5 rounded-lg text-text-muted hover:text-danger hover:bg-danger/10 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Build -> Test -> Staging -> Production Stepper */}
      <ReleaseStepper currentStage={release.currentStage} status={release.status} />

      <div className="pt-2.5 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2 text-2xs text-text-muted">
        <div className="inline-flex items-center gap-1.5">
          <User className="w-3.5 h-3.5 text-info" />
          <span>
            Owner: <strong className="text-text-primary">{release.owner}</strong>
          </span>
        </div>

        <div className="inline-flex items-center gap-1.5 tabular-nums">
          <Calendar className="w-3.5 h-3.5 text-text-muted" />
          <span>{formatLastRun(release.date)}</span>
        </div>
      </div>
    </div>
  );
}
