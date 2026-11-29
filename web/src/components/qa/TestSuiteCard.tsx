import { Clock, Play, RefreshCw } from 'lucide-react';
import type { TestSuite, TestSuiteStatus } from '../../types/dashboard';
import { formatLastRun } from '../../utils/formatters';

interface TestSuiteCardProps {
  suite: TestSuite;
  isRunning: boolean;
  onRunSuite: (suiteId: string) => void;
}

const STATUS_STYLES: Record<TestSuiteStatus, string> = {
  passed: 'bg-success/10 text-success border-success/25',
  failed: 'bg-danger/10 text-danger border-danger/25',
  running: 'bg-info/10 text-info border-info/25',
  pending: 'bg-warning/10 text-warning border-warning/25',
};

const STATUS_LABELS: Record<TestSuiteStatus, string> = {
  passed: 'Passed',
  failed: 'Failed',
  running: 'Running',
  pending: 'Pending',
};

export function TestSuiteCard({
  suite,
  isRunning,
  onRunSuite,
}: TestSuiteCardProps) {
  const passRate = suite.total > 0 ? Math.round((suite.passed / suite.total) * 100) : 0;
  const activeRun = isRunning || suite.status === 'running';

  return (
    <div className="bg-surface-1 border border-border-subtle hover:border-info/35 rounded-xl p-4 sm:p-5 shadow-xs space-y-3.5 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="text-sm font-semibold text-text-primary leading-snug">{suite.name}</h4>
          {suite.environment && (
            <span className="inline-block mt-1 px-2 py-0.5 rounded text-2xs font-semibold uppercase tracking-wide bg-surface-2 border border-border-subtle text-text-muted">
              {suite.environment}
            </span>
          )}
        </div>

        <span
          className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-2xs font-medium uppercase border ${STATUS_STYLES[suite.status]}`}
        >
          {activeRun && <RefreshCw className="w-2.5 h-2.5 animate-spin" />}
          <span>{STATUS_LABELS[suite.status]}</span>
        </span>
      </div>

      {/* Pass-rate progress bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-2xs">
          <span className="text-text-muted font-medium">Pass Rate</span>
          <span className="tabular-nums font-semibold text-info ">
            {passRate}%
          </span>
        </div>
        <div
          className="h-2 w-full rounded-full bg-surface-2 overflow-hidden border border-border-subtle"
          role="progressbar"
          aria-valuenow={passRate}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${suite.name} pass rate`}
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${
 suite.failed > 0
                ? 'bg-warning'
                : activeRun
                ? 'bg-info'
                : 'bg-success'
            }`}
            style={{ width: `${passRate}%` }}
          />
        </div>
      </div>

      {/* Counts grid */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="p-2 rounded-lg bg-surface-2 border border-border-subtle">
          <div className="text-2xs font-semibold text-text-muted">Total</div>
          <div className="text-sm font-semibold tabular-nums text-text-primary ">
            {suite.total}
          </div>
        </div>
        <div className="p-2 rounded-lg bg-surface-2 border border-border-subtle">
          <div className="text-2xs font-semibold text-text-muted">Passed</div>
          <div className="text-sm font-semibold tabular-nums text-success ">
            {suite.passed}
          </div>
        </div>
        <div className="p-2 rounded-lg bg-surface-2 border border-border-subtle">
          <div className="text-2xs font-semibold text-text-muted">Failed</div>
          <div
            className={`text-sm font-semibold font-mono tabular-nums ${
 suite.failed > 0 ? 'text-danger' : 'text-text-muted'
            }`}
          >
            {suite.failed}
          </div>
        </div>
      </div>

      {/* Footer: last run & Run suite action */}
      <div className="pt-2.5 border-t border-border-subtle flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-2xs text-text-muted min-w-0">
          <Clock className="w-3.5 h-3.5 shrink-0 text-info" />
          <span className="truncate">Last run: {formatLastRun(suite.lastRun)}</span>
        </div>

        <button
          type="button"
          onClick={() => onRunSuite(suite.id)}
          disabled={activeRun}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-info/10 hover:bg-info/20 text-info border border-info/25 text-xs font-semibold transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
        >
          {activeRun ? (
            <>
              <RefreshCw className="w-3 h-3 animate-spin" />
              <span>Running...</span>
            </>
          ) : (
            <>
              <Play className="w-3 h-3" />
              <span>Run suite</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

