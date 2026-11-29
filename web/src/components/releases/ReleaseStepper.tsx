import { AlertCircle, Check, CircleDot } from 'lucide-react';
import {
  RELEASE_STAGES,
  type ReleaseStage,
  type ReleaseStatus,
} from '../../types/dashboard';

interface ReleaseStepperProps {
  currentStage: ReleaseStage;
  status: ReleaseStatus;
}

export function ReleaseStepper({ currentStage, status }: ReleaseStepperProps) {
  const currentIdx = RELEASE_STAGES.indexOf(currentStage);

  return (
    <div
      className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2"
      aria-label={`Release pipeline stage: ${currentStage} (${status})`}
    >
      {RELEASE_STAGES.map((stage, stagePosition) => {
        const isCompleted =
          stagePosition < currentIdx ||
          (stagePosition === currentIdx && stage === 'Production' && status === 'Success');
        const isCurrent = stagePosition === currentIdx;
        const isFailedCurrent = isCurrent && status === 'Failed';

        let containerClass =
          'bg-surface-2/60 border-border-subtle text-text-muted';
        let dotClass = 'bg-surface-1 border-border-strong text-text-muted';
        let labelClass = 'text-text-muted font-medium';

        if (isFailedCurrent) {
          containerClass =
            'bg-danger/10 border-danger/40 ring-1 ring-danger/25 text-danger';
          dotClass = 'bg-danger border-danger text-surface';
          labelClass = 'text-danger font-semibold';
        } else if (isCompleted) {
          containerClass =
            'bg-success/10 border-success/30 text-success';
          dotClass = 'bg-success border-success text-surface';
          labelClass = 'text-success font-semibold';
        } else if (isCurrent) {
          containerClass =
            'bg-info/10 border-info/50 ring-1 ring-info/30 text-info';
          dotClass = 'bg-accent border-info text-accent-fg';
          labelClass = 'text-info font-semibold';
        }

        return (
          <div
            key={stage}
            aria-current={isCurrent ? 'step' : undefined}
            className={`relative rounded-lg border px-2.5 py-2 flex items-center gap-2 transition-colors ${containerClass}`}
          >
            <span
              className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 text-2xs tabular-nums ${dotClass}`}
            >
              {isFailedCurrent ? (
                <AlertCircle className="w-3 h-3" />
              ) : isCompleted ? (
                <Check className="w-3 h-3" />
              ) : isCurrent ? (
                <CircleDot className="w-3 h-3" />
              ) : (
                <span>{stagePosition + 1}</span>
              )}
            </span>

            <div className="min-w-0 flex-1">
              <div className={`text-2xs truncate ${labelClass}`}>{stage}</div>
              <div className="text-2xs opacity-80">
                {isFailedCurrent
                  ? 'Failed'
                  : isCompleted
                  ? 'Done'
                  : isCurrent
                  ? 'Active'
                  : 'Pending'}
              </div>
            </div>

            {stagePosition < RELEASE_STAGES.length - 1 && (
              <span
                aria-hidden="true"
                className="hidden sm:block text-2xs text-text-muted/60 tabular-nums shrink-0"
              >
                →
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

