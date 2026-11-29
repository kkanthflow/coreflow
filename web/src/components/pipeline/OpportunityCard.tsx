import { Building2, Trash2 } from 'lucide-react';
import {
  OPPORTUNITY_STAGES,
  type Opportunity,
  type OpportunityStage,
} from '../../types/dashboard';
import { formatINR } from '../../utils/formatters';

interface OpportunityCardProps {
  opportunity: Opportunity;
  onStageChange: (id: string, stage: OpportunityStage) => void;
  onRemove: (id: string) => void;
  onDragStart: (id: string) => void;
}

export function OpportunityCard({
  opportunity,
  onStageChange,
  onRemove,
  onDragStart,
}: OpportunityCardProps) {
  return (
    <div
      draggable
      onDragStart={() => onDragStart(opportunity.id)}
      className="group bg-surface-1 border border-border-subtle hover:border-info/40 rounded-xl p-3.5 shadow-xs space-y-2.5 transition-all cursor-grab active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-xs font-semibold text-text-primary leading-snug line-clamp-2">
          {opportunity.name}
        </h4>
        <button
          type="button"
          onClick={() => onRemove(opportunity.id)}
          title={`Delete ${opportunity.name}`}
          aria-label={`Delete ${opportunity.name}`}
          className="opacity-60 group-hover:opacity-100 focus:opacity-100 p-1 text-text-muted hover:text-danger hover:bg-danger/10 rounded transition-all shrink-0 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex items-center gap-1.5 text-2xs text-text-muted">
        <Building2 className="w-3 h-3 text-info shrink-0" />
        <span className="truncate">{opportunity.client}</span>
      </div>

      <div className="pt-2 border-t border-border-subtle flex items-center justify-between gap-2">
        <span className="text-xs font-semibold tabular-nums text-info">
          {formatINR(opportunity.amount)}
        </span>

        <select
          aria-label={`Change stage for ${opportunity.name}`}
          value={opportunity.stage}
          onChange={(e) => onStageChange(opportunity.id, e.target.value as OpportunityStage)}
          className="px-1.5 py-0.5 rounded bg-surface-2 border border-border-subtle text-2xs font-semibold text-text-primary focus:outline-none focus:ring-1 focus:ring-info cursor-pointer"
        >
          {OPPORTUNITY_STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {stage}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

