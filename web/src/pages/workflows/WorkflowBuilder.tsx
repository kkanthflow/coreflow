import React, { useState, useEffect, useRef, Fragment } from 'react';
import { useNavigate, useParams, Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  Plus,
  Trash2,
  Check,
  Sliders,
  Zap,
  Filter,
  ListChecks,
  Flag,
} from 'lucide-react';
import { useWorkspace } from '../../hooks/useWorkspace';
import { supabase } from '../../lib/supabase';

interface ConditionItem {
  field: string;
  operator: string;
  value: any;
  logicalOperator: 'AND' | 'OR';
}

interface ActionItem {
  id: string;
  type: string;
  config: Record<string, any>;
  order: number;
}

const TRIGGER_OPTIONS = [
  { value: 'task_created', label: 'Task Created', desc: 'Runs whenever a new task is created' },
  { value: 'task_updated', label: 'Task Updated', desc: 'Runs whenever task status, priority or fields change' },
  { value: 'task_assigned', label: 'Task Assigned', desc: 'Runs when a task is assigned to a team member' },
  { value: 'task_completed', label: 'Task Completed', desc: 'Runs when a task is marked done or completed' },
  { value: 'task_overdue', label: 'Task Overdue', desc: 'Runs when a task passes its due date without completion' },
  { value: 'project_created', label: 'Project Created', desc: 'Runs when a new project is created' },
  { value: 'project_status_changed', label: 'Project Status Changed', desc: 'Runs when a project status changes' },
  { value: 'form_submitted', label: 'Form Submitted', desc: 'Runs when an intake request form is received' },
  { value: 'approval_completed', label: 'Approval Completed', desc: 'Runs when an approval request is approved' },
  { value: 'schedule_cron', label: 'Scheduled Time Reached', desc: 'Runs on a configured recurring time schedule' },
  { value: 'webhook_inbound', label: 'Authenticated Webhook', desc: 'Runs when an external authenticated webhook POSTs' },
];

const OPERATOR_OPTIONS = [
  { value: 'equals', label: 'equals' },
  { value: 'not_equals', label: 'does not equal' },
  { value: 'greater_than', label: 'is greater than' },
  { value: 'less_than', label: 'is less than' },
  { value: 'contains', label: 'contains' },
  { value: 'not_contains', label: 'does not contain' },
  { value: 'is_empty', label: 'is empty' },
  { value: 'is_not_empty', label: 'is not empty' },
];

const ACTION_OPTIONS = [
  { value: 'create_task', label: 'Create Task', desc: 'Automatically generate a new task' },
  { value: 'update_task', label: 'Update Task', desc: 'Update status, priority or attributes' },
  { value: 'assign_task', label: 'Assign Task', desc: 'Route task to a designated team member' },
  { value: 'create_subtasks', label: 'Create Subtasks', desc: 'Generate multiple subtasks from checklist' },
  { value: 'create_project', label: 'Create Project', desc: 'Provision a new project from template' },
  { value: 'update_project_status', label: 'Update Project Status', desc: 'Advance or update project milestone status' },
  { value: 'send_notification', label: 'Send Notification', desc: 'Dispatch in-app and push notification' },
  { value: 'send_email', label: 'Send Email', desc: 'Dispatch notification email to recipient' },
  { value: 'create_approval_request', label: 'Request Approval', desc: 'Pause pipeline until manager signs off' },
  { value: 'send_webhook', label: 'Send Outbound Webhook', desc: 'Securely post JSON payload to external endpoint' },
  { value: 'escalate_task', label: 'Escalate Task', desc: 'Escalate task priority to urgent and alert owner' },
];

const triggerLabel = (v: string) => TRIGGER_OPTIONS.find((o) => o.value === v)?.label || v.replace(/_/g, ' ');
const actionLabel = (v: string) => ACTION_OPTIONS.find((o) => o.value === v)?.label || v.replace(/_/g, ' ');
const conditionSummary = (conds: ConditionItem[]) =>
  conds.length === 0 ? 'Always — no conditions' : conds.length === 1 ? '1 condition must match' : `${conds.length} conditions must match`;

const actionDetail = (a: ActionItem): string | undefined => {
  const c = a.config || {};
  if (a.type === 'send_webhook') return c.url ? `POST to ${c.url}` : 'No destination URL yet';
  if (a.type === 'send_notification') return c.message || c.title || undefined;
  if (a.type === 'create_task' || a.type === 'create_approval_request') return c.title || 'No title yet';
  return ACTION_OPTIONS.find((o) => o.value === a.type)?.desc;
};

/*
 * Canvas nodes. Colour marks the role of a step, never decoration: green starts the run,
 * bronze is the gate that can stop it, neutral steps are the actions, dashed is the finish.
 */
const NODE_TONE = {
  trigger: 'bg-accent text-accent-fg',
  gate: 'bg-sand/30 text-oxblood',
  action: 'bg-surface-3 text-main',
  end: 'bg-surface-2 text-muted',
} as const;

function WfNode({
  icon: Icon,
  tone,
  kicker,
  title,
  detail,
  selected,
  onSelect,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  tone: keyof typeof NODE_TONE;
  kicker: string;
  title: string;
  detail?: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`w-full text-left rounded-lg border px-4 py-3 shadow-xs transition-[border-color,box-shadow,background-color] duration-150 ${
        tone === 'end' ? 'border-dashed' : ''
      } ${
        selected
          ? 'bg-elevated border-accent ring-[3px] ring-accent/15'
          : 'bg-elevated/90 border-line hover:border-line-strong hover:bg-elevated'
      }`}
    >
      <span className="flex items-center gap-2.5 min-w-0">
        <span className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${NODE_TONE[tone]}`} aria-hidden>
          <Icon size={14} />
        </span>
        <span className="min-w-0">
          <span className="block text-2xs font-semibold uppercase tracking-[0.08em] text-muted">{kicker}</span>
          <span className="block text-sm font-semibold text-main truncate">{title}</span>
        </span>
      </span>
      {detail && <span className="mt-1.5 block text-xs text-muted leading-snug pl-[2.375rem] line-clamp-2 break-words">{detail}</span>}
    </button>
  );
}

/** The connector between two steps: the run continues downwards. */
function WfLink({ dashed = false }: { dashed?: boolean }) {
  return (
    <li aria-hidden className="flex justify-center py-0.5">
      <span className={`block w-0 h-6 border-l-2 ${dashed ? 'border-dashed border-line-strong' : 'border-ember/60'}`} />
    </li>
  );
}

export default function WorkflowBuilder() {
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const location = useLocation();
  const { orgId } = useWorkspace();

  const isEditing = Boolean(id);
  const templatePreset = (location.state as any)?.template;

  // Workflow Core State
  const [name, setName] = useState(templatePreset?.name || '');
  const [description, setDescription] = useState(templatePreset?.description || '');
  const [category, setCategory] = useState(templatePreset?.category || 'project_task');
  const [status, setStatus] = useState<'draft' | 'active' | 'paused'>(templatePreset?.status || 'active');

  // Step 1: Trigger
  const [triggerType, setTriggerType] = useState(templatePreset?.trigger_type || 'task_created');
  const [triggerConfig, setTriggerConfig] = useState<Record<string, any>>(templatePreset?.trigger_config || {});

  // Step 2: Conditions
  const [conditions, setConditions] = useState<ConditionItem[]>(templatePreset?.conditions || []);

  // Step 3: Actions
  const [actions, setActions] = useState<ActionItem[]>(() => {
    if (templatePreset?.actions) {
      return templatePreset.actions.map((a: any, idx: number) => ({
        ...a,
        id: a.id || `act_${Date.now()}_${idx}`,
        order: a.order || idx + 1,
      }));
    }
    return [
      {
        id: `act_${Date.now()}_1`,
        type: 'send_notification',
        config: { title: 'Workflow Executed: {{task.title}}', message: 'Action successfully processed.' },
        order: 1,
      },
    ];
  });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [activeStep, setActiveStep] = useState<'trigger' | 'conditions' | 'actions' | 'preview'>('trigger');
  const [focusedActionId, setFocusedActionId] = useState<string | null>(null);

  // On narrow screens the inspector sits below the canvas: bring it into view when a step is chosen,
  // so tapping a node visibly does something. (Skipped on first render.)
  const firstStepRender = useRef(true);
  useEffect(() => {
    if (firstStepRender.current) { firstStepRender.current = false; return; }
    if (window.matchMedia('(min-width: 1024px)').matches) return;
    document.getElementById('wf-inspector')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [activeStep]);

  // Selecting an action node opens the actions inspector and brings that action into view.
  const focusAction = (actionId: string) => {
    setActiveStep('actions');
    setFocusedActionId(actionId);
    requestAnimationFrame(() =>
      document.getElementById(`wf-action-${actionId}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    );
  };

  const apiUrl = '/api';

  // Load existing workflow if editing
  useEffect(() => {
    if (!id) return;
    const loadExisting = async () => {
      setLoading(true);
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (!token) return;

        const res = await fetch(`${apiUrl}/workflows/${id}${orgId ? `?orgId=${orgId}` : ''}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            ...(orgId ? { 'x-organization-id': orgId } : {}),
          },
        });

        if (!res.ok) throw new Error('Failed to load workflow.');
        const json = await res.json();
        const wf = json.workflow;

        setName(wf.name);
        setDescription(wf.description || '');
        setCategory(wf.category || 'project_task');
        setStatus(wf.status || 'draft');
        setTriggerType(wf.trigger_type);
        setTriggerConfig(wf.trigger_config || {});
        setConditions(wf.conditions || []);
        setActions(wf.actions || []);
      } catch (err: any) {
        setErrors([err.message || 'Error loading workflow.']);
      } finally {
        setLoading(false);
      }
    };

    loadExisting();
  }, [id, apiUrl, orgId]);

  // Add condition
  const handleAddCondition = () => {
    setConditions((prev) => [
      ...prev,
      { field: 'priority', operator: 'equals', value: 'urgent', logicalOperator: 'AND' },
    ]);
  };

  const handleRemoveCondition = (index: number) => {
    setConditions((prev) => prev.filter((_, i) => i !== index));
  };

  // Add action
  const handleAddAction = () => {
    const nextOrder = actions.length + 1;
    setActions((prev) => [
      ...prev,
      {
        id: `act_${Date.now()}_${nextOrder}`,
        type: 'create_task',
        config: { title: 'New Automated Task', priority: 'medium' },
        order: nextOrder,
      },
    ]);
  };

  const handleRemoveAction = (actionId: string) => {
    setActions((prev) => prev.filter((a) => a.id !== actionId));
  };

  // Live client-side validation
  const validatePipeline = (): string[] => {
    const errs: string[] = [];
    if (!name.trim()) errs.push('Workflow Name is required.');
    if (!triggerType) errs.push('A trigger event must be selected.');
    if (actions.length === 0) errs.push('At least one action is required.');

    actions.forEach((a, idx) => {
      if (a.type === 'create_task' && !a.config.title) {
        errs.push(`Action #${idx + 1} (Create Task): Task title is required.`);
      }
      if (a.type === 'send_webhook' && !a.config.url) {
        errs.push(`Action #${idx + 1} (Send Webhook): Destination URL is required.`);
      }
    });

    return errs;
  };

  // Save workflow
  const handleSave = async (targetStatus?: 'draft' | 'active' | 'paused') => {
    const validationErrs = validatePipeline();
    if (validationErrs.length > 0) {
      setErrors(validationErrs);
      return;
    }

    setSaving(true);
    setErrors([]);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error('Not authenticated.');

      const payload = {
        name: name.trim(),
        description: description.trim(),
        category,
        status: targetStatus || status,
        trigger_type: triggerType,
        trigger_config: triggerConfig,
        conditions,
        actions: actions.map((a, idx) => ({ ...a, order: idx + 1 })),
        orgId: orgId || null,
      };

      const endpoint = isEditing ? `${apiUrl}/workflows/${id}` : `${apiUrl}/workflows`;
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(`${endpoint}${orgId ? `?orgId=${orgId}` : ''}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          ...(orgId ? { 'x-organization-id': orgId } : {}),
        },
        body: JSON.stringify(payload),
      });

      const resJson = await res.json();
      if (!res.ok) {
        if (resJson.errorCode === 'QUOTA_EXCEEDED_WORKFLOWS') {
          throw new Error(resJson.error);
        }
        if (resJson.errors && Array.isArray(resJson.errors)) {
          throw new Error(resJson.errors.map((e: any) => e.message).join(' | '));
        }
        throw new Error(resJson.error || 'Failed to save workflow.');
      }

      navigate('/workflows');
    } catch (err: any) {
      setErrors([err.message]);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center space-y-3">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs tabular-nums text-muted">Loading workflow definition…</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-line pb-4">
        <div className="flex items-center gap-3">
          <Link aria-label="Back to workflows"
            to="/workflows"
            className="btn btn-secondary btn-icon"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="t-page-title">
              {isEditing ? 'Edit workflow' : 'New workflow'}
            </h1>
            <p className="text-sm text-muted mt-1">
              Select a step on the canvas to configure it. Steps run top to bottom.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => handleSave('draft')}
            disabled={saving}
            className="btn btn-secondary"
          >
            Save draft
          </button>
          <button
            onClick={() => handleSave('active')}
            disabled={saving}
            className="btn btn-primary"
          >
            <Check size={14} />
            <span>{saving ? 'Saving…' : 'Save and activate'}</span>
          </button>
        </div>
      </div>

      {/* Validation Error Banner */}
      {errors.length > 0 && (
        <div role="alert" className="p-4 rounded-lg bg-danger/10 border border-danger/30 text-danger text-xs space-y-1">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle size={15} />
            <span>Fix these before saving:</span>
          </div>
          <ul className="list-disc pl-5 space-y-0.5">
            {errors.map((e, idx) => (
              <li key={idx}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      {/* ── Workflow Metadata ── */}
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,3fr)] gap-3">
        <div className="contents">
          <div className="space-y-1.5">
            <label htmlFor="workflowbuilder-workflow-name" className="field-label !mb-0">Name <span className="text-danger" aria-hidden>*</span></label>
            <input id="workflowbuilder-workflow-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Auto-Assign Urgent Tasks & Notify Owner"
              className="input"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="workflowbuilder-category" className="field-label !mb-0">Category</label>
            <select id="workflowbuilder-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="input"
            >
              <option value="project_task">Project & Tasks</option>
              <option value="deadline_reminder">Deadlines & Escalations</option>
              <option value="team_notifications">Team Notifications</option>
              <option value="approval">Approval Workflows</option>
              <option value="recurring_task">Recurring Tasks</option>
              <option value="project_status">Project Status</option>
              <option value="client_onboarding">Client Onboarding</option>
              <option value="form_request">Form Requests</option>
              <option value="webhook">Webhook & Integration</option>
              <option value="exception_escalation">Exceptions & Escalations</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="workflowbuilder-description-optional" className="field-label !mb-0">Description <span className="text-faint font-normal">(optional)</span></label>
          <input id="workflowbuilder-description-optional"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what this automation accomplishes..."
            className="input"
          />
        </div>
      </div>

      {/* ── Editor: the run order as a node canvas, with an inspector for the selected step ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(360px,440px)] border border-line rounded-lg overflow-hidden bg-surface">
        <section
          aria-label="Workflow steps, in run order"
          className="wf-canvas relative px-4 py-8 sm:px-8 lg:min-h-[600px] lg:max-h-[calc(100dvh-16rem)] overflow-y-auto"
        >
          <ol className="relative mx-auto w-full max-w-sm">
            <li>
              <WfNode
                icon={Zap}
                tone="trigger"
                kicker="When"
                title={triggerLabel(triggerType)}
                detail={
                  triggerType === 'schedule_cron'
                    ? `Schedule ${triggerConfig.cron || '0 9 * * 1'}`
                    : TRIGGER_OPTIONS.find((o) => o.value === triggerType)?.desc
                }
                selected={activeStep === 'trigger'}
                onSelect={() => setActiveStep('trigger')}
              />
            </li>
            <WfLink />
            <li>
              <WfNode
                icon={Filter}
                tone="gate"
                kicker="Only if"
                title={conditionSummary(conditions)}
                detail={
                  conditions.length
                    ? conditions
                        .slice(0, 3)
                        .map((c) => `${c.field || 'field'} ${OPERATOR_OPTIONS.find((o) => o.value === c.operator)?.label || c.operator} ${c.value ?? ''}`.trim())
                        .join(' · ') + (conditions.length > 3 ? ` · +${conditions.length - 3} more` : '')
                    : 'Every trigger event continues to the actions.'
                }
                selected={activeStep === 'conditions'}
                onSelect={() => setActiveStep('conditions')}
              />
            </li>
            {actions.map((a, i) => (
              <Fragment key={a.id}>
                <WfLink />
                <li>
                <WfNode
                  icon={ListChecks}
                  tone="action"
                  kicker={`Then · step ${i + 1}`}
                  title={actionLabel(a.type)}
                  detail={actionDetail(a)}
                  selected={activeStep === 'actions' && (focusedActionId === a.id || (!focusedActionId && i === 0))}
                  onSelect={() => focusAction(a.id)}
                />
                </li>
              </Fragment>
            ))}
            <WfLink dashed />
            <li>
              <button
                type="button"
                onClick={() => {
                  handleAddAction();
                  setActiveStep('actions');
                }}
                className="w-full rounded-lg border border-dashed border-line-strong bg-surface/60 px-4 py-2.5 text-sm font-medium text-muted hover:text-main hover:border-accent/60 hover:bg-surface transition-colors flex items-center justify-center gap-1.5"
              >
                <Plus size={14} aria-hidden /> Add an action
              </button>
            </li>
            <WfLink dashed />
            <li>
              <WfNode
                icon={Flag}
                tone="end"
                kicker="Finish"
                title="Review and save"
                detail={`${actions.length} ${actions.length === 1 ? 'action runs' : 'actions run'} in this order.`}
                selected={activeStep === 'preview'}
                onSelect={() => setActiveStep('preview')}
              />
            </li>
          </ol>
        </section>

        <div
          id="wf-inspector"
          aria-label="Step settings"
          role="region"
          className="scroll-mt-16 border-t lg:border-t-0 lg:border-l border-line bg-surface lg:max-h-[calc(100dvh-16rem)] overflow-y-auto"
        >
      {/* ── STEP 1: TRIGGER ── */}
      {activeStep === 'trigger' && (
        <div className="p-5 space-y-4">
          <div className="space-y-1">
            <h3 className="t-section-title">When this happens</h3>
            <p className="text-xs text-muted">What application event starts this automation?</p>
          </div>

          <div className="grid grid-cols-1 gap-1.5 pt-1" role="group" aria-label="Trigger event">
            {TRIGGER_OPTIONS.map((opt) => (
              <button
                type="button"
                key={opt.value}
                onClick={() => setTriggerType(opt.value)}
                aria-pressed={triggerType === opt.value}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors ${
                  triggerType === opt.value
                    ? 'bg-brand-soft border-accent/50'
                    : 'bg-surface border-line hover:border-line-strong hover:bg-surface-2'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-main">{opt.label}</h4>
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
 triggerType === opt.value
                        ? 'border-accent bg-accent text-accent-fg'
                        : 'border-line-strong'
                    }`}
                  >
                    {triggerType === opt.value && <Check size={10} />}
                  </div>
                </div>
                <p className="text-xs text-muted mt-0.5 leading-relaxed">{opt.desc}</p>
              </button>
            ))}
          </div>

          {triggerType === 'schedule_cron' && (
            <div className="p-4 rounded-lg bg-surface-2 border border-line space-y-2 mt-4">
              <label htmlFor="workflowbuilder-schedule-expression-cron" className="text-xs font-semibold text-main">Schedule Expression (Cron)</label>
              <input id="workflowbuilder-schedule-expression-cron"
                type="text"
                value={triggerConfig.cron || '0 9 * * 1'}
                onChange={(e) => setTriggerConfig({ ...triggerConfig, cron: e.target.value })}
                placeholder="0 9 * * 1 (Every Monday at 9am)"
                className="input font-code text-xs"
              />
              <span className="text-2xs text-muted">Format: minute hour day-of-month month day-of-week</span>
            </div>
          )}

          <div className="flex justify-end pt-4">
            <button
              onClick={() => setActiveStep('conditions')}
              className="btn btn-secondary btn-sm"
            >
              <span>Next: conditions</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 2: CONDITIONS ── */}
      {activeStep === 'conditions' && (
        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h3 className="t-section-title">Only if</h3>
              <p className="text-xs text-muted">Actions run only when these conditions match.</p>
            </div>
            <button
              onClick={handleAddCondition}
              className="btn btn-secondary btn-sm"
            >
              <Plus size={13} />
              <span>Add condition</span>
            </button>
          </div>

          {conditions.length === 0 ? (
            <div className="py-8 text-center rounded-lg border border-dashed border-line-strong space-y-2">
              <Sliders size={20} className="text-muted mx-auto" />
              <p className="text-xs text-muted">No conditions set. This workflow will run for every trigger event.</p>
              <button
                onClick={handleAddCondition}
                className="text-xs text-accent hover:underline font-semibold"
              >
                + Add a filter condition
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {conditions.map((cond, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-2 p-3 rounded-lg bg-surface-2 border border-line"
                >
                  <span className="w-6 h-6 rounded-md bg-surface border border-line flex items-center justify-center text-2xs tabular-nums text-muted shrink-0">
                    {idx + 1}
                  </span>

                  <input
                    type="text"
                    value={cond.field}
                    onChange={(e) => {
                      const updated = [...conditions];
                      updated[idx].field = e.target.value;
                      setConditions(updated);
                    }}
                    placeholder="field (e.g. priority, status, title)"
                    aria-label={`Condition ${idx + 1} field`}
                    className="input h-9 text-xs"
                  />

                  <select
                    value={cond.operator}
                    onChange={(e) => {
                      const updated = [...conditions];
                      updated[idx].operator = e.target.value;
                      setConditions(updated);
                    }}
                    aria-label={`Condition ${idx + 1} operator`}
                    className="input h-9 text-xs col-start-2"
                  >
                    {OPERATOR_OPTIONS.map((op) => (
                      <option key={op.value} value={op.value}>
                        {op.label}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={cond.value}
                    onChange={(e) => {
                      const updated = [...conditions];
                      updated[idx].value = e.target.value;
                      setConditions(updated);
                    }}
                    placeholder="target value (e.g. urgent, done)"
                    aria-label={`Condition ${idx + 1} value`}
                    className="input h-9 text-xs col-start-2"
                  />

                  <button
                    type="button"
                    onClick={() => handleRemoveCondition(idx)}
                    aria-label={`Remove condition ${idx + 1}`}
                    className="btn btn-ghost btn-icon hover:!text-danger col-start-3 row-start-1"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-between pt-4 border-t border-line">
            <button
              onClick={() => setActiveStep('trigger')}
              className="btn btn-ghost btn-sm"
            >
              Back
            </button>
            <button
              onClick={() => setActiveStep('actions')}
              className="btn btn-secondary btn-sm"
            >
              <span>Next: actions</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 3: ACTIONS ── */}
      {activeStep === 'actions' && (
        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h3 className="t-section-title">Then do this, in order</h3>
              <p className="text-xs text-muted">Actions execute sequentially when trigger & conditions match.</p>
            </div>
            <button
              onClick={handleAddAction}
              className="btn btn-secondary btn-sm"
            >
              <Plus size={13} />
              <span>Add action</span>
            </button>
          </div>

          <div className="space-y-3">
            {actions.map((act, idx) => (
              <div
                key={act.id}
                id={`wf-action-${act.id}`}
                className={`p-4 rounded-lg border space-y-3 scroll-mt-4 transition-colors ${
                  focusedActionId === act.id ? 'bg-brand-soft/60 border-accent/50' : 'bg-surface-2 border-line'
                }`}
              >
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-md bg-accent text-accent-fg flex items-center justify-center text-2xs tabular-nums font-semibold">
                      {idx + 1}
                    </span>
                    <span className="text-xs font-semibold text-main">Action {idx + 1}</span>
                  </div>
                  {actions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveAction(act.id)}
                      aria-label={`Remove action ${idx + 1}`}
                      className="btn btn-ghost btn-icon hover:!text-danger"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <div className="space-y-1">
                    <label htmlFor={`workflowbuilder-action-type-${act.id}`} className="field-label !mb-0">Action Type</label>
                    <select id={`workflowbuilder-action-type-${act.id}`}
                      value={act.type}
                      onChange={(e) => {
                        const updated = [...actions];
                        updated[idx].type = e.target.value;
                        setActions(updated);
                      }}
                      className="input h-9 text-xs"
                    >
                      {ACTION_OPTIONS.map((ao) => (
                        <option key={ao.value} value={ao.value}>
                          {ao.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Config based on action type */}
                  {act.type === 'create_task' && (
                    <div className="space-y-1">
                      <label htmlFor={`workflowbuilder-task-title-template-${act.id}`} className="field-label !mb-0">Task Title Template</label>
                      <input id={`workflowbuilder-task-title-template-${act.id}`}
                        type="text"
                        value={act.config.title || ''}
                        onChange={(e) => {
                          const updated = [...actions];
                          updated[idx].config.title = e.target.value;
                          setActions(updated);
                        }}
                        placeholder="e.g. Follow up on {{project.title}}"
                        className="input h-9 text-xs"
                      />
                    </div>
                  )}

                  {act.type === 'send_notification' && (
                    <div className="space-y-1 sm:col-span-2">
                      <label htmlFor={`workflowbuilder-notification-message-${act.id}`} className="field-label !mb-0">Notification Message</label>
                      <input id={`workflowbuilder-notification-message-${act.id}`}
                        type="text"
                        value={act.config.message || ''}
                        onChange={(e) => {
                          const updated = [...actions];
                          updated[idx].config.message = e.target.value;
                          setActions(updated);
                        }}
                        placeholder="Notification body with {{task.title}} interpolation..."
                        className="input h-9 text-xs"
                      />
                    </div>
                  )}

                  {act.type === 'send_webhook' && (
                    <div className="space-y-1 sm:col-span-2">
                      <label htmlFor={`workflowbuilder-destination-webhook-url-ssrf-pro-${act.id}`} className="field-label !mb-0">Webhook URL <span className="text-faint font-normal">(private and local addresses are blocked)</span></label>
                      <input id={`workflowbuilder-destination-webhook-url-ssrf-pro-${act.id}`}
                        type="url"
                        value={act.config.url || ''}
                        onChange={(e) => {
                          const updated = [...actions];
                          updated[idx].config.url = e.target.value;
                          setActions(updated);
                        }}
                        placeholder="https://api.yourdomain.com/webhook"
                        className="input h-9 text-xs"
                      />
                    </div>
                  )}

                  {act.type === 'create_approval_request' && (
                    <div className="space-y-1 sm:col-span-2">
                      <label htmlFor={`workflowbuilder-approval-request-title-${act.id}`} className="field-label !mb-0">Approval Request Title</label>
                      <input id={`workflowbuilder-approval-request-title-${act.id}`}
                        type="text"
                        value={act.config.title || ''}
                        onChange={(e) => {
                          const updated = [...actions];
                          updated[idx].config.title = e.target.value;
                          setActions(updated);
                        }}
                        placeholder="e.g. Sign-off Required for Deliverables"
                        className="input h-9 text-xs"
                      />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between pt-4 border-t border-line">
            <button
              onClick={() => setActiveStep('conditions')}
              className="btn btn-ghost btn-sm"
            >
              Back
            </button>
            <button
              onClick={() => setActiveStep('preview')}
              className="btn btn-secondary btn-sm"
            >
              <span>Next: review</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 4: PREVIEW ── */}
      {activeStep === 'preview' && (
        <div className="p-5 space-y-6">
          <div className="space-y-1">
            <h3 className="t-section-title">Review the run order</h3>
            <p className="text-xs text-muted">Check the order the steps run in before saving.</p>
          </div>

          <ol className="divide-y divide-line border border-line rounded-lg text-sm">
            <li className="flex gap-3 px-4 py-3">
              <span className="w-14 shrink-0 text-xs text-muted pt-0.5">When</span>
              <span className="text-main">{triggerLabel(triggerType)}</span>
            </li>
            <li className="flex gap-3 px-4 py-3">
              <span className="w-14 shrink-0 text-xs text-muted pt-0.5">Only if</span>
              <span className="text-main">{conditionSummary(conditions)}</span>
            </li>
            {actions.map((a, i) => (
              <li key={a.id} className="flex gap-3 px-4 py-3">
                <span className="w-14 shrink-0 text-xs text-muted pt-0.5 tabular-nums">Then {i + 1}</span>
                <span className="text-main">{actionLabel(a.type)}</span>
              </li>
            ))}
          </ol>

          <div className="flex justify-between pt-4 border-t border-line">
            <button
              onClick={() => setActiveStep('actions')}
              className="btn btn-ghost btn-sm"
            >
              Back
            </button>
            <button
              onClick={() => handleSave('active')}
              disabled={saving}
              className="btn btn-primary"
            >
              <Check size={14} />
              <span>{saving ? 'Activating…' : 'Save and activate'}</span>
            </button>
          </div>
        </div>
      )}
        </div>
      </div>
    </div>
  );
}
