import { useMemo, useState } from 'react';
import { Plus, Rocket } from 'lucide-react';
import { useReleases } from '../../hooks/useReleases';
import type { CreateReleaseInput } from '../../types/dashboard';
import { toast } from '../ui/Toast';
import { SectionEmpty } from '../ui/SectionEmpty';
import { SectionError } from '../ui/SectionError';
import { SectionSkeleton } from '../ui/SectionSkeleton';
import { AddReleaseModal } from './AddReleaseModal';
import { ReleaseCard } from './ReleaseCard';

interface ReleasePipelineProps {
  deptId: string;
  orgId: string;
}

export function ReleasePipeline({ deptId, orgId }: ReleasePipelineProps) {
  const {
    releases,
    isLoading,
    isError,
    error,
    refetch,
    addRelease,
    isAdding,
    advanceRelease,
    removeRelease,
  } = useReleases(deptId, orgId);

  const [isModalOpen, setIsModalOpen] = useState(false);

  const summary = useMemo(() => {
    const successCount = releases.filter((r) => r.status === 'Success').length;
    const inProgressCount = releases.filter((r) => r.status === 'In progress').length;
    const failedCount = releases.filter((r) => r.status === 'Failed').length;
    return {
      total: releases.length,
      successCount,
      inProgressCount,
      failedCount,
    };
  }, [releases]);

  const handleCreate = async (input: CreateReleaseInput) => {
    try {
      await addRelease(input);
      toast.success(`Release ${input.versionTag} created.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create release.';
      toast.error(msg);
    }
  };

  const handleAdvance = async (id: string) => {
    try {
      const updated = await advanceRelease(id);
      if (updated) {
        toast.success(`${updated.versionTag} moved to ${updated.currentStage} (${updated.status}).`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to advance release.';
      toast.error(msg);
    }
  };

  const handleRemove = async (id: string) => {
    try {
      await removeRelease(id);
      toast.success('Release tag removed.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to remove release.';
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">Release Tags & Staging Pipeline</h3>
          <p className="text-xs text-text-muted mt-0.5">
            Promotion flow across Build → Test → Staging → Production environments.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {!isLoading && !isError && summary.total > 0 && (
            <div className="flex items-center gap-1.5 text-2xs tabular-nums">
              <span className="px-2 py-0.5 rounded-full bg-success/10 text-success border border-success/20 font-semibold">
                {summary.successCount} Success
              </span>
              <span className="px-2 py-0.5 rounded-full bg-info/10 text-info border border-info/20 font-semibold">
                {summary.inProgressCount} In progress
              </span>
              {summary.failedCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-danger/10 text-danger border border-danger/20 font-semibold">
                  {summary.failedCount} Failed
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="btn btn-primary"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add release</span>
          </button>
        </div>
      </div>

      {isLoading && <SectionSkeleton variant="cards" count={3} />}

      {!isLoading && isError && (
        <SectionError
          title="Could not load release pipeline"
          message={error?.message || 'An error occurred while loading deployment releases.'}
          onRetry={() => void refetch()}
        />
      )}

      {!isLoading && !isError && releases.length === 0 && (
        <SectionEmpty
          icon={Rocket}
          title="No release tags in pipeline"
          description="Tag your next build to track its progression from Build → Test → Staging → Production."
          actionLabel="Add release"
          onAction={() => setIsModalOpen(true)}
        />
      )}

      {!isLoading && !isError && releases.length > 0 && (
        <div className="space-y-3.5">
          {releases.map((release) => (
            <ReleaseCard
              key={release.id}
              release={release}
              onAdvance={(id) => {
                void handleAdvance(id);
              }}
              onRemove={(id) => {
                void handleRemove(id);
              }}
            />
          ))}
        </div>
      )}

      <AddReleaseModal
        isOpen={isModalOpen}
        isSubmitting={isAdding}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreate}
      />
    </div>
  );
}

