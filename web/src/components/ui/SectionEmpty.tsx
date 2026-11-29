import type { ReactNode } from 'react';
import { Plus } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface SectionEmptyProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryAction?: ReactNode;
}

export function SectionEmpty({ icon: Icon, title, description, actionLabel, onAction, secondaryAction }: SectionEmptyProps) {
  return (
    <div className="border border-dashed border-line-strong rounded-xl px-6 py-10 text-center">
      <span className="w-10 h-10 rounded-lg bg-surface-2 text-muted flex items-center justify-center mx-auto" aria-hidden>
        <Icon className="w-5 h-5" strokeWidth={1.75} />
      </span>
      <h4 className="mt-3 text-sm font-semibold text-main">{title}</h4>
      <p className="mt-1 text-sm text-muted max-w-sm mx-auto">{description}</p>
      {(actionLabel || secondaryAction) && (
        <div className="mt-4 flex items-center justify-center gap-2 flex-wrap">
          {actionLabel && onAction && (
            <button type="button" onClick={onAction} className="btn btn-primary btn-sm">
              <Plus className="w-3.5 h-3.5" aria-hidden />
              {actionLabel}
            </button>
          )}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
