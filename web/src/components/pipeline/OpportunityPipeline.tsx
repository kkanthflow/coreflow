import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useOpportunities } from '../../hooks/useOpportunities';
import {
  OPPORTUNITY_STAGES,
  type CreateOpportunityInput,
  type Opportunity,
  type OpportunityStage,
} from '../../types/dashboard';
import { formatINR } from '../../utils/formatters';
import { toast } from '../ui/Toast';
import { SectionError } from '../ui/SectionError';
import { SectionSkeleton } from '../ui/SectionSkeleton';
import { AddOpportunityModal } from './AddOpportunityModal';
import { OpportunityCard } from './OpportunityCard';

interface OpportunityPipelineProps {
  deptId: string;
  orgId: string;
  onMutated?: () => void;
}

interface StageBucket {
  stage: OpportunityStage;
  items: Opportunity[];
  count: number;
  totalValue: number;
}

const STAGE_BADGE_COLORS: Record<OpportunityStage, string> = {
  Lead: 'bg-line-strong/10 text-muted  border-line-strong/20',
  Qualified: 'bg-info/10 text-info border-info/20',
  Proposal: 'bg-info/10 text-info border-info/20',
  Negotiation: 'bg-warning/10 text-warning border-warning/20',
  Won: 'bg-success/10 text-success border-success/20',
  Lost: 'bg-danger/10 text-danger border-danger/20',
};

export function OpportunityPipeline({ deptId, orgId, onMutated }: OpportunityPipelineProps) {
  const {
    opportunities,
    isLoading,
    isError,
    error,
    refetch,
    addOpportunity,
    isAdding,
    updateStage,
    removeOpportunity,
  } = useOpportunities(deptId, orgId);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalStage, setModalStage] = useState<OpportunityStage>('Lead');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<OpportunityStage | null>(null);

  const stageBuckets = useMemo<StageBucket[]>(() => {
    const grouped: Record<OpportunityStage, Opportunity[]> = {
      Lead: [],
      Qualified: [],
      Proposal: [],
      Negotiation: [],
      Won: [],
      Lost: [],
    };

    for (const opp of opportunities) {
      const targetBucket = grouped[opp.stage] ?? grouped.Lead;
      targetBucket.push(opp);
    }

    return OPPORTUNITY_STAGES.map((stage) => {
      const items = grouped[stage] ?? [];
      const totalValue = items.reduce((sum, item) => {
        const numericAmount = Number.isFinite(item.amount) ? item.amount : 0;
        return sum + Math.max(0, numericAmount);
      }, 0);
      return {
        stage,
        items,
        count: items.length,
        totalValue,
      };
    });
  }, [opportunities]);

  const totalPipelineAmount = useMemo(
    () =>
      opportunities.reduce((sum, opp) => {
        const numericAmount = Number.isFinite(opp.amount) ? opp.amount : 0;
        return sum + Math.max(0, numericAmount);
      }, 0),
    [opportunities],
  );

  const handleOpenAddModal = (defaultStage: OpportunityStage = 'Lead') => {
    setModalStage(defaultStage);
    setIsModalOpen(true);
  };

  const handleCreate = async (input: CreateOpportunityInput) => {
    try {
      await addOpportunity(input);
      toast.success('Opportunity added to pipeline.');
      onMutated?.();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to add opportunity.';
      toast.error(message);
      throw err;
    }
  };

  const handleStageChange = async (id: string, stage: OpportunityStage) => {
    try {
      await updateStage({ id, stage });
      toast.success(`Opportunity moved to ${stage}.`);
      onMutated?.();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update stage.';
      toast.error(message);
    }
  };

  const handleRemove = async (id: string) => {
    try {
      await removeOpportunity(id);
      toast.success('Opportunity removed.');
      onMutated?.();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to remove opportunity.';
      toast.error(message);
    }
  };

  const handleDropOnStage = (targetStage: OpportunityStage) => {
    setDragOverStage(null);
    if (!draggedId) return;
    const current = opportunities.find((o) => o.id === draggedId);
    setDraggedId(null);
    if (current && current.stage !== targetStage) {
      void handleStageChange(current.id, targetStage);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">Opportunity Stage Pipeline</h3>
          <p className="text-xs text-text-muted mt-0.5">
            Track deal progression across stages • Total valuation:{' '}
            <span
              data-testid="pipeline-total-valuation"
              className="tabular-nums font-semibold text-info"
            >
              {formatINR(totalPipelineAmount)}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleOpenAddModal('Lead')}
          className="btn btn-primary self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add opportunity</span>
        </button>
      </div>

      {isLoading && <SectionSkeleton variant="board" count={6} />}

      {!isLoading && isError && (
        <SectionError
          title="Could not load opportunity pipeline"
          message={error?.message || 'An error occurred while loading pipeline stages.'}
          onRetry={() => void refetch()}
        />
      )}

      {!isLoading && !isError && (
        <>
          {/* Compact Stage Funnel Summary Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {stageBuckets.map((bucket) => (
              <div
                key={`funnel-${bucket.stage}`}
                data-testid={`stage-summary-${bucket.stage}`}
                className="bg-surface-1 border border-border-subtle rounded-xl p-3 shadow-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-2xs font-medium uppercase border ${STAGE_BADGE_COLORS[bucket.stage]}`}
                  >
                    {bucket.stage}
                  </span>
                  <span className="text-xs tabular-nums font-semibold text-text-primary ">
                    {bucket.count}
                  </span>
                </div>
                <div className="text-xs tabular-nums font-semibold text-info pt-0.5">
                  {formatINR(bucket.totalValue)}
                </div>
              </div>
            ))}
          </div>

          {/* 6-Stage Interactive Kanban Columns */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-3">
            {stageBuckets.map((bucket) => {
              const isDropTarget = dragOverStage === bucket.stage;
              return (
                <div
                  key={bucket.stage}
                  data-testid={`stage-column-${bucket.stage}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverStage(bucket.stage);
                  }}
                  onDragLeave={() => setDragOverStage(null)}
                  onDrop={() => handleDropOnStage(bucket.stage)}
                  className={`bg-surface-2/60 border rounded-xl p-3 flex flex-col gap-2.5 min-h-[220px] transition-colors ${
 isDropTarget
                      ? 'border-info ring-1 ring-info/40 bg-info/5'
                      : 'border-border-subtle'
                  }`}
                >
                  <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-text-primary">
                          {bucket.stage}
                        </span>
                        <span className="px-1.5 py-0.2 rounded-full text-2xs tabular-nums font-semibold bg-surface-1 border border-border-subtle text-text-muted ">
                          {bucket.count}
                        </span>
                      </div>
                      <div className="text-2xs tabular-nums font-semibold text-info mt-0.5">
                        {formatINR(bucket.totalValue)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenAddModal(bucket.stage)}
                      title={`Add deal to ${bucket.stage}`}
                      aria-label={`Add deal to ${bucket.stage}`}
                      className="p-1 rounded-lg bg-surface-1 hover:bg-surface-3 border border-border-subtle text-text-muted hover:text-info transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {bucket.items.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-border-subtle rounded-lg p-4 text-center gap-1">
                      <span className="text-2xs font-medium text-text-muted">
                        No deals yet
                      </span>
                      <span className="text-2xs text-text-muted/80">
                        Click &ldquo;+&rdquo; to add a deal
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-2.5 flex-1">
                      {bucket.items.map((opp) => (
                        <OpportunityCard
                          key={opp.id}
                          opportunity={opp}
                          onStageChange={(id, nextStage) => {
                            void handleStageChange(id, nextStage);
                          }}
                          onRemove={(id) => {
                            void handleRemove(id);
                          }}
                          onDragStart={setDraggedId}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      <AddOpportunityModal
        isOpen={isModalOpen}
        isSubmitting={isAdding}
        initialStage={modalStage}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreate}
      />
    </div>
  );
}
