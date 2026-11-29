import { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Plus } from 'lucide-react';
import { useChecklists } from '../../hooks/useChecklists';
import { useTestSuites } from '../../hooks/useTestSuites';
import type { CreateChecklistInput } from '../../types/dashboard';
import { toast } from '../ui/Toast';
import { SectionEmpty } from '../ui/SectionEmpty';
import { SectionError } from '../ui/SectionError';
import { SectionSkeleton } from '../ui/SectionSkeleton';
import { AddChecklistModal } from './AddChecklistModal';
import { ChecklistCard } from './ChecklistCard';
import { TestSuiteCard } from './TestSuiteCard';

interface QASectionProps {
  deptId: string;
  orgId: string;
}

export function QASection({ deptId, orgId }: QASectionProps) {
  const {
    suites,
    isLoading: suitesLoading,
    isError: suitesIsError,
    error: suitesError,
    refetch: refetchSuites,
    runSuite,
    runningSuiteId,
  } = useTestSuites(deptId, orgId);

  const {
    checklists,
    isLoading: checklistsLoading,
    isError: checklistsIsError,
    error: checklistsError,
    refetch: refetchChecklists,
    addChecklist,
    isAdding,
    toggleItem,
    removeChecklist,
  } = useChecklists(deptId, orgId);

  const [isModalOpen, setIsModalOpen] = useState(false);

  const summary = useMemo(() => {
    const totalTests = suites.reduce((acc, s) => acc + s.total, 0);
    const totalPassed = suites.reduce((acc, s) => acc + s.passed, 0);
    const totalFailed = suites.reduce((acc, s) => acc + s.failed, 0);
    const overallPassRate = totalTests > 0 ? Math.round((totalPassed / totalTests) * 100) : 0;

    const totalChecklistItems = checklists.reduce((acc, c) => acc + c.items.length, 0);
    const completedChecklistItems = checklists.reduce(
      (acc, c) => acc + c.items.filter((i) => i.completed).length,
      0,
    );

    return {
      totalTests,
      totalPassed,
      totalFailed,
      overallPassRate,
      totalChecklistItems,
      completedChecklistItems,
    };
  }, [suites, checklists]);

  const isLoading = suitesLoading || checklistsLoading;
  const isError = suitesIsError || checklistsIsError;

  const handleRunSuite = async (suiteId: string) => {
    try {
      const updated = await runSuite(suiteId);
      if (updated) {
        toast.success(`${updated.name} completed: ${updated.passed}/${updated.total} passed.`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to run test suite.';
      toast.error(msg);
    }
  };

  const handleAddChecklist = async (input: CreateChecklistInput) => {
    try {
      await addChecklist(input);
      toast.success('QA checklist created.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create checklist.';
      toast.error(msg);
    }
  };

  const handleToggleItem = async (checklistId: string, itemId: string) => {
    try {
      await toggleItem({ checklistId, itemId });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to toggle item.';
      toast.error(msg);
    }
  };

  const handleRemoveChecklist = async (checklistId: string) => {
    try {
      await removeChecklist(checklistId);
      toast.success('Checklist removed.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to remove checklist.';
      toast.error(msg);
    }
  };

  const handleRetry = () => {
    void refetchSuites();
    void refetchChecklists();
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">
            Quality Assurance Checklists & Test Suites
          </h3>
          <p className="text-xs text-text-muted mt-0.5">
            Automated regression coverage and manual pre-release sign-off checklists.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="btn btn-primary self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add checklist</span>
        </button>
      </div>

      {isLoading && <SectionSkeleton variant="cards" count={4} />}

      {!isLoading && isError && (
        <SectionError
          title="Could not load QA suites and checklists"
          message={
            suitesError?.message ||
            checklistsError?.message ||
            'Couldn’t load QA results.'
          }
          onRetry={handleRetry}
        />
      )}

      {!isLoading && !isError && suites.length === 0 && checklists.length === 0 && (
        <SectionEmpty
          icon={ClipboardCheck}
          title="No QA test suites or checklists configured"
          description="Create your first pre-release verification checklist or register test suites to track pass rates."
          actionLabel="Add checklist"
          onAction={() => setIsModalOpen(true)}
        />
      )}

      {!isLoading && !isError && (suites.length > 0 || checklists.length > 0) && (
        <>
          {/* Aggregate Pass-Rate Banner */}
          <div className="bg-surface-1 border border-border-subtle rounded-xl p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-info" />
                <span className="text-xs font-semibold text-text-primary">
                  Aggregate Suite Pass Rate
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs tabular-nums">
                <span className="text-text-muted tabular-nums">
                  {summary.totalPassed}/{summary.totalTests} tests passing
                </span>
                {summary.totalFailed > 0 && (
                  <span className="text-danger font-semibold tabular-nums">
                    {summary.totalFailed} failed
                  </span>
                )}
                <span className="text-sm font-semibold text-info tabular-nums">
                  {summary.overallPassRate}%
                </span>
              </div>
            </div>

            <div
              className="h-2.5 w-full rounded-full bg-surface-2 overflow-hidden border border-border-subtle"
              role="progressbar"
              aria-valuenow={summary.overallPassRate}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Overall QA pass rate"
            >
              <div
                className={`h-full rounded-full transition-all duration-500 ${
 summary.overallPassRate === 100 ? 'bg-success' : 'bg-info'
                }`}
                style={{ width: `${summary.overallPassRate}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-2xs text-text-muted pt-0.5">
              <span>{suites.length} active test suite{suites.length === 1 ? '' : 's'}</span>
              <span>
                Checklists: {summary.completedChecklistItems}/{summary.totalChecklistItems} items verified
              </span>
            </div>
          </div>

          {/* Test Suites Grid */}
          {suites.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-medium text-text-muted">
                  Automated Test Suites ({suites.length})
                </h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {suites.map((suite) => (
                  <TestSuiteCard
                    key={suite.id}
                    suite={suite}
                    isRunning={runningSuiteId === suite.id}
                    onRunSuite={(id) => {
                      void handleRunSuite(id);
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Expandable Checklists */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-medium text-text-muted">
                Manual Verification Checklists ({checklists.length})
              </h4>
            </div>

            {checklists.length === 0 ? (
              <SectionEmpty
                icon={ClipboardCheck}
                title="No manual verification checklists"
                description="Add a checklist with verification steps for release readiness sign-off."
                actionLabel="Add checklist"
                onAction={() => setIsModalOpen(true)}
              />
            ) : (
              <div className="space-y-3">
                {checklists.map((checklist) => (
                  <ChecklistCard
                    key={checklist.id}
                    checklist={checklist}
                    onToggleItem={(cid, iid) => {
                      void handleToggleItem(cid, iid);
                    }}
                    onRemoveChecklist={(cid) => {
                      void handleRemoveChecklist(cid);
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}

      <AddChecklistModal
        isOpen={isModalOpen}
        isSubmitting={isAdding}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleAddChecklist}
      />
    </div>
  );
}
