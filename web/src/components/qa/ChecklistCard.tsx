import { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Trash2 } from 'lucide-react';
import type { Checklist } from '../../types/dashboard';
import { formatLastRun } from '../../utils/formatters';

interface ChecklistCardProps {
  checklist: Checklist;
  defaultExpanded?: boolean;
  onToggleItem: (checklistId: string, itemId: string) => void;
  onRemoveChecklist: (checklistId: string) => void;
}

export function ChecklistCard({
  checklist,
  defaultExpanded = true,
  onToggleItem,
  onRemoveChecklist,
}: ChecklistCardProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const { completedCount, totalCount, progressPercent } = useMemo(() => {
    const total = checklist.items.length;
    const completed = checklist.items.filter((item) => item.completed).length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { completedCount: completed, totalCount: total, progressPercent: pct };
  }, [checklist.items]);

  return (
    <div className="bg-surface-1 border border-border-subtle rounded-xl shadow-xs overflow-hidden transition-colors">
      <div className="p-4 flex items-center justify-between gap-3">
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((prev) => !prev)}
          className="flex-1 flex items-start gap-2.5 text-left min-w-0 cursor-pointer group"
        >
          <span className="mt-0.5 text-text-muted group-hover:text-info transition-colors shrink-0">
            {isExpanded ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-sm font-semibold text-text-primary group-hover:text-info dark:group-hover:text-info transition-colors">
                {checklist.title}
              </h4>
              <span className="px-2 py-0.5 rounded-full text-2xs tabular-nums font-semibold bg-info/10 text-info border border-info/20 ">
                {completedCount}/{totalCount}
              </span>
            </div>
            {checklist.description && (
              <p className="text-xs text-text-muted mt-0.5 line-clamp-2">
                {checklist.description}
              </p>
            )}
          </div>
        </button>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-2 w-24">
            <div className="flex-1 h-1.5 rounded-full bg-surface-2 overflow-hidden border border-border-subtle">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
 progressPercent === 100 ? 'bg-success' : 'bg-info'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="text-2xs tabular-nums font-semibold text-text-muted w-8 text-right">
              {progressPercent}%
            </span>
          </div>

          <button
            type="button"
            onClick={() => onRemoveChecklist(checklist.id)}
            aria-label={`Remove ${checklist.title}`}
            className="p-1.5 rounded-lg text-text-muted hover:text-danger hover:bg-danger/10 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="border-t border-border-subtle bg-surface-2/40 px-4 py-3 space-y-2">
          {checklist.items.length === 0 ? (
            <p className="text-xs text-text-muted py-1">No checklist items added.</p>
          ) : (
            <ul className="space-y-1.5">
              {checklist.items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={item.completed}
                    onClick={() => onToggleItem(checklist.id, item.id)}
                    className="w-full flex items-center gap-2.5 p-2 rounded-lg bg-surface-1 hover:bg-surface-2 border border-border-subtle text-left transition-colors cursor-pointer"
                  >
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
 item.completed
                          ? 'bg-accent border-info text-accent-fg'
                          : 'bg-surface-1 border-border-strong'
                      }`}
                    >
                      {item.completed && <Check className="w-3 h-3" />}
                    </span>
                    <span
                      className={`text-xs transition-colors ${
 item.completed
                          ? 'line-through text-text-muted'
                          : 'text-text-primary font-medium'
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="pt-1 text-2xs text-text-muted text-right">
            Updated {formatLastRun(checklist.updatedAt)}
          </div>
        </div>
      )}
    </div>
  );
}

