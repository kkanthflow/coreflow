import React, { type ReactNode, useEffect } from 'react';
import { X } from 'lucide-react';
import { FOX_THINKING } from '../../lib/mascot';

/* ── 1. Page header ──────────────────────────────────────────────────────── */
interface PageHeaderProps {
  title: string;
  description?: string;
  badge?: string;
  actions?: ReactNode;
  breadcrumbs?: { label: string; href?: string }[];
}

export function PageHeader({ title, description, badge, actions, breadcrumbs }: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-x-6 gap-y-3 pb-4 mb-6 border-b border-line">
      <div className="min-w-0">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted mb-1.5">
            {breadcrumbs.map((b, i) => (
              <React.Fragment key={i}>
                {i > 0 && <span aria-hidden className="text-faint">/</span>}
                {b.href ? (
                  <a href={b.href} className="hover:text-main">{b.label}</a>
                ) : (
                  <span className={i === breadcrumbs.length - 1 ? 'text-main' : ''}>{b.label}</span>
                )}
              </React.Fragment>
            ))}
          </nav>
        )}
        <div className="flex items-center gap-2.5">
          <h1 className="t-page-title">{title}</h1>
          {badge && (
            <span className="badge-bronze">
              {badge}
            </span>
          )}
        </div>
        {description && <p className="text-sm text-muted mt-1 max-w-2xl leading-relaxed">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0 flex-wrap">{actions}</div>}
    </div>
  );
}

/* ── 2. Metric strip: one bordered row of figures, divided by hairlines ── */
export interface MetricItem {
  label: string;
  value: string | number;
  indicator?: string;
  /** Kept for API compatibility; values are always neutral (accent is reserved for actions). */
  isOrange?: boolean;
  trend?: string;
  color?: string;
}

export interface MetricStripProps {
  metrics?: MetricItem[];
  items?: MetricItem[];
}

const ACRONYMS = new Set(['QA', 'OKR', 'OKRS', 'CAC', 'MQL', 'SQL', 'KPI', 'HR', 'API', 'GST', 'INR', 'USD', 'CI', 'CD', 'ID', 'MRR', 'ARR', 'SLA', 'P&L', 'ROI', 'CRM', 'RBAC']);

/** Older screens pass labels in ALL CAPS; present them in sentence case for readability. */
function displayLabel(label: string) {
  if (label !== label.toUpperCase() || !/[A-Z]/.test(label)) return label;
  const words = label.toLowerCase().split(/(\s+)/);
  return words
    .map((w, i) => {
      if (ACRONYMS.has(w.toUpperCase())) return w.toUpperCase();
      return i === 0 ? w.charAt(0).toUpperCase() + w.slice(1) : w;
    })
    .join('');
}

/** Let the last cell absorb leftover columns so the strip never shows an empty cell. */
function fillSpan(index: number, count: number) {
  if (index !== count - 1) return '';
  const cls: string[] = [];
  if (count % 2 === 1) cls.push('col-span-2');
  const r3 = count % 3;
  cls.push(r3 === 1 ? 'sm:col-span-3' : r3 === 2 ? 'sm:col-span-2' : 'sm:col-span-1');
  cls.push('lg:col-span-1');
  return cls.join(' ');
}

export function MetricStrip({ metrics, items }: MetricStripProps) {
  const list = metrics || items || [];
  if (list.length === 0) return null;
  const cols =
    list.length >= 6 ? 'lg:grid-cols-6' : list.length === 5 ? 'lg:grid-cols-5' : list.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3';

  return (
    <dl className={`grid grid-cols-2 sm:grid-cols-3 ${cols} gap-px bg-line border border-line rounded-lg overflow-hidden`}>
      {list.map((m, i) => (
        <div key={m.label} className={`bg-surface px-4 py-3.5 min-w-0 ${fillSpan(i, list.length)}`}>
          <dt className="text-xs text-muted truncate">{displayLabel(m.label)}</dt>
          <dd className="mt-1.5 text-2xl t-figure truncate">
            {m.value}
          </dd>
          {(m.indicator || m.trend) && (
            <dd className="mt-0.5 text-2xs text-muted truncate">{m.indicator || m.trend}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}

/* ── 3. Status badge ────────────────────────────────────────────────────── */
export type StatusType = 'active' | 'planning' | 'review' | 'completed' | 'on_hold' | 'critical' | 'paid' | 'pending' | 'overdue' | 'cancelled' | 'draft';

type Tone = 'neutral' | 'accent' | 'info' | 'success' | 'warning' | 'danger';
/** Tones map onto the shared .badge-* classes in index.css. */
const TONE: Record<Tone, string> = {
  neutral: 'badge-neutral',
  accent: 'badge-accent',
  info: 'badge-info',
  success: 'badge-success',
  warning: 'badge-warning',
  danger: 'badge-danger',
};
const DOT: Record<Tone, string> = {
  neutral: 'bg-faint', accent: 'bg-accent', info: 'bg-info', success: 'bg-success', warning: 'bg-warning', danger: 'bg-danger',
};

const STATUS_MAP: Record<string, { label: string; tone: Tone }> = {
  active: { label: 'Active', tone: 'accent' },
  in_progress: { label: 'In progress', tone: 'info' },
  planning: { label: 'Planning', tone: 'neutral' },
  todo: { label: 'To do', tone: 'neutral' },
  review: { label: 'In review', tone: 'warning' },
  completed: { label: 'Completed', tone: 'success' },
  done: { label: 'Done', tone: 'success' },
  paid: { label: 'Paid', tone: 'success' },
  partially_paid: { label: 'Partially paid', tone: 'warning' },
  unpaid: { label: 'Unpaid', tone: 'info' },
  settled: { label: 'Settled', tone: 'success' },
  on_hold: { label: 'On hold', tone: 'warning' },
  pending: { label: 'Pending', tone: 'warning' },
  critical: { label: 'Critical', tone: 'danger' },
  overdue: { label: 'Overdue', tone: 'danger' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
  draft: { label: 'Draft', tone: 'neutral' },
};

export function StatusSignal({ status, label }: { status: string; label?: string }) {
  const s = STATUS_MAP[status.toLowerCase()] || { label: status.replace(/_/g, ' '), tone: 'neutral' as Tone };
  return (
    <span className={`${TONE[s.tone]} gap-1.5`}>
      <span className={`w-1.5 h-1.5 rounded-full ${DOT[s.tone]}`} aria-hidden />
      {label || s.label}
    </span>
  );
}

/* ── 4. Progress bar ────────────────────────────────────────────────────── */
export function TrajectoryProgress({ value, color, height = 4 }: { value: number; color?: string; height?: number }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className="w-full bg-surface-3 rounded-full overflow-hidden"
      style={{ height }}
    >
      <div
        className="h-full rounded-full bg-ember transition-[width] duration-500 ease-out"
        style={{ width: `${clamped}%`, ...(color ? { backgroundColor: color } : {}) }}
      />
    </div>
  );
}

/* ── 5. Side inspector panel ────────────────────────────────────────────── */
interface ContextInspectorProps {
  title: string;
  subtitle?: string;
  badge?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

export function ContextInspector({ title, subtitle, badge, onClose, children, footer }: ContextInspectorProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <>
      <div className="fixed inset-0 z-40 bg-scrim/35 animate-fade-in" onClick={onClose} aria-hidden />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-elevated border-l border-line shadow-lg flex flex-col animate-fade-in"
      >
        <div className="h-14 px-5 border-b border-line flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-main truncate">{title}</h2>
              {badge && (
                <span className="text-2xs font-medium px-1.5 py-0.5 rounded bg-surface-2 text-muted border border-line">{badge}</span>
              )}
            </div>
            {subtitle && <p className="text-xs text-muted truncate">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="btn btn-ghost btn-icon" aria-label="Close panel">
            <X size={16} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-5">{children}</div>
        {footer && <div className="p-4 border-t border-line shrink-0">{footer}</div>}
      </aside>
    </>
  );
}

/* ── 6. Empty state ─────────────────────────────────────────────────────── */
interface EmptyStateProps {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  title: string;
  description: string;
  action?: { label: string; onClick: () => void };
  /** First-use and guidance states: the thinking fox replaces the icon. Use sparingly. */
  showFox?: boolean;
}

export function EmptyState({ icon: Icon, title, description, action, showFox }: EmptyStateProps) {
  return (
    <div className="py-12 px-4 text-center">
      {showFox ? (
        <img
          src={FOX_THINKING.src}
          srcSet={FOX_THINKING.srcSet}
          sizes="96px"
          width={FOX_THINKING.width}
          height={FOX_THINKING.height}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="w-24 h-auto object-contain mx-auto mb-3 select-none"
        />
      ) : (
        <span className="w-10 h-10 rounded-lg bg-surface-2 text-muted flex items-center justify-center mx-auto mb-3" aria-hidden>
          <Icon size={18} />
        </span>
      )}
      <h3 className="text-sm font-semibold text-main">{title}</h3>
      <p className="text-sm text-muted mt-1 max-w-sm mx-auto">{description}</p>
      {action && (
        <button type="button" onClick={action.onClick} className="btn btn-primary btn-sm mt-4">
          {action.label}
        </button>
      )}
    </div>
  );
}

/* ── 7. Skeleton rows ───────────────────────────────────────────────────── */
export function SkeletonRow({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-2 py-2" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-10 skeleton" />
      ))}
    </div>
  );
}
