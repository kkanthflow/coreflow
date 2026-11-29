import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeft,
  Zap,
  Search,
} from 'lucide-react';
import { WORKFLOW_TEMPLATES } from './workflowTemplatesData';

export default function WorkflowTemplates() {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [search, setSearch] = useState('');

  const filtered = WORKFLOW_TEMPLATES.filter((t) => {
    const matchCat = selectedCategory === 'all' || t.category === selectedCategory;
    const matchSearch =
      !search ||
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase()) ||
      t.category.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const handleUseTemplate = (template: any) => {
    navigate('/workflows/new', { state: { template } });
  };

  return (
    <div className="space-y-6">
      {/* ── Top Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-divider pb-5">
        <div className="flex items-center gap-3">
          <Link aria-label="Back to workflows"
            to="/workflows"
            className="p-2 rounded-xl bg-card-bg hover:bg-hover border border-divider text-muted hover:text-main transition-colors"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-semibold text-main tracking-tight">Workflow templates</h1>
            </div>
            <p className="text-sm text-muted mt-1">
              Start from a ready-made workflow for routing, approvals, reminders and escalations.
            </p>
          </div>
        </div>

        <Link
          to="/workflows/new"
          className="btn btn-primary self-start sm:self-auto"
        >
          <Zap size={14} />
          <span>Blank workflow</span>
        </Link>
      </div>

      {/* ── Filter Bar ── */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-2xl bg-card-bg border border-divider">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input aria-label="Search templates by keyword, category, or action"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates by keyword, category, or action..."
            className="w-full bg-hover/50 border border-divider rounded-xl pl-9 pr-4 py-2 text-xs text-main placeholder-muted focus:outline-none focus:border-accent/50"
          />
        </div>

        <select
          aria-label="Filter by category"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="bg-hover/50 border border-divider rounded-xl px-3 py-2 text-xs text-main focus:outline-none focus:border-accent/50"
        >
          <option value="all">All categories</option>
          <option value="project_task">A. Project & Tasks</option>
          <option value="deadline_reminder">B. Deadlines & Escalation</option>
          <option value="team_notifications">C. Team Notifications</option>
          <option value="approval">D. Approvals</option>
          <option value="recurring_task">E. Recurring Tasks</option>
          <option value="project_status">F. Project Status</option>
          <option value="client_onboarding">G. Client Onboarding</option>
          <option value="form_request">H. Form Requests</option>
          <option value="webhook">I. Webhooks</option>
          <option value="exception_escalation">J. Exceptions</option>
        </select>
      </div>

      {/* ── Templates: each one shows its rule as trigger → conditions → actions ── */}
      <ul className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
        {filtered.map((tmpl, idx) => (
          <li key={idx} className="card p-5 flex flex-col gap-4 hover:border-line-strong transition-colors">
            <div className="min-w-0">
              <p className="eyebrow">{humanise(tmpl.category)}</p>
              <h3 className="mt-1.5 text-base font-semibold text-main">{tmpl.name}</h3>
              <p className="mt-1 text-sm text-muted leading-relaxed line-clamp-2">{tmpl.description}</p>
            </div>

            <ol className="flex flex-wrap items-center gap-1.5 text-xs" aria-label="How this rule runs">
              <li className="badge-accent h-6 px-2"><Zap size={11} aria-hidden /> {triggerLabel(tmpl.trigger_type)}</li>
              <li aria-hidden className="text-faint">→</li>
              <li className="badge-neutral h-6 px-2">
                {tmpl.conditions.length === 0 ? 'Always' : `If ${tmpl.conditions.length} condition${tmpl.conditions.length === 1 ? '' : 's'}`}
              </li>
              <li aria-hidden className="text-faint">→</li>
              {tmpl.actions.slice(0, 2).map((a: any, i: number) => (
                <li key={i} className="badge-neutral h-6 px-2 text-main">{actionLabel(a?.type)}</li>
              ))}
              {tmpl.actions.length > 2 && <li className="text-muted">+{tmpl.actions.length - 2} more</li>}
            </ol>

            <div className="mt-auto flex justify-end">
              <button type="button" onClick={() => handleUseTemplate(tmpl)} className="btn btn-secondary btn-sm">
                Use template <ArrowRight size={13} aria-hidden />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Plain-language names for the engine's trigger and action keys. */
const TRIGGER_LABELS: Record<string, string> = {
  schedule_cron: 'On a schedule',
  webhook_inbound: 'Incoming webhook',
  approval_completed: 'Approval granted',
};
const ACTION_LABELS: Record<string, string> = {
  create_approval_request: 'Request approval',
  send_webhook: 'Send webhook',
  update_project_status: 'Update project status',
};
function humanise(key?: string) {
  const s = String(key || '').replace(/_/g, ' ').trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
}
function triggerLabel(key: string) {
  return TRIGGER_LABELS[key] || humanise(key);
}
function actionLabel(key?: string) {
  return (key && ACTION_LABELS[key]) || humanise(key) || 'Action';
}
