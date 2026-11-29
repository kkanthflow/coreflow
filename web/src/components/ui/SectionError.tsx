import { AlertTriangle, RefreshCw } from 'lucide-react';
import { FOX_HEAD } from '../../lib/mascot';

interface SectionErrorProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function SectionError({ title = 'This section could not be loaded', message, onRetry }: SectionErrorProps) {
  return (
    <div role="alert" className="border border-danger/25 bg-danger/[0.04] rounded-xl px-5 py-4 flex items-start gap-3">
      <AlertTriangle className="w-4 h-4 text-danger shrink-0 mt-0.5" aria-hidden />
      <div className="min-w-0 flex-1">
        <h4 className="text-sm font-semibold text-main">{title}</h4>
        <p className="text-sm text-muted mt-0.5">{message}</p>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('auvryn:open-fox-help'))}
          className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-main underline underline-offset-2"
        >
          <img src={FOX_HEAD} alt="" width={16} height={16} className="w-4 h-4 rounded-full" />
          Get help with this page
        </button>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn btn-secondary btn-sm shrink-0">
          <RefreshCw className="w-3.5 h-3.5" aria-hidden />
          Try again
        </button>
      )}
    </div>
  );
}
