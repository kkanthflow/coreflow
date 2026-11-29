import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useWorkspace } from '../hooks/useWorkspace';
import { ArrowLeft, Save, Sparkles, Building2, Layers, Clock } from 'lucide-react';
import { PageHeader } from '../components/ui/ObsidianPrimitives';
import { toast } from '../components/ui/Toast';

const COVER_COLORS = [
  '#5D866C', '#A08266', '#2C4E3C', '#7D5F45',
  '#527C88', '#8A7F4E', '#6B716C', '#B4876A'
];

interface DeptProjectConfig {
  project_types?: Array<{
    key: string;
    label: string;
    description?: string;
    default_stage?: string;
  }>;
  workflow_stages?: Array<{
    key: string;
    label: string;
    order?: number;
    color?: string;
  }>;
  custom_fields?: Array<{
    key: string;
    label: string;
    type: 'text' | 'number' | 'date';
    required?: boolean;
    placeholder?: string;
  }>;
}

export default function NewProject() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { orgId, hasOrgOversight, assignedDepartmentId } = useWorkspace();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');
  const [coverColor, setCoverColor] = useState(COVER_COLORS[0]);
  const [dueDate, setDueDate] = useState('');
  const [departmentId, setDepartmentId] = useState<string>('');
  const [departments, setDepartments] = useState<any[]>([]);

  // Department-specific project configuration state
  const [projectType, setProjectType] = useState<string>('standard');
  const [workflowStage, setWorkflowStage] = useState<string>('planning');
  const [customMetadata, setCustomMetadata] = useState<Record<string, any>>({});

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [quotaError, setQuotaError] = useState<{
    message: string;
    upgradeUrl: string;
  } | null>(null);

  useEffect(() => {
    async function loadDepts() {
      if (!orgId) return;
      const { data } = await supabase
        .from('departments')
        .select('id, name, color, module_configurations')
        .eq('org_id', orgId);
      setDepartments(data || []);

      // If user has an assigned department and is not leadership, lock to their department
      if (!hasOrgOversight && assignedDepartmentId) {
        setDepartmentId(assignedDepartmentId);
      } else if (data && data.length > 0 && !departmentId) {
        setDepartmentId(data[0].id);
      }
    }
    loadDepts();
  }, [orgId, hasOrgOversight, assignedDepartmentId]);

  // Selected department & its specific project configuration
  const selectedDept = useMemo(() => {
    return departments.find(d => d.id === departmentId) || null;
  }, [departments, departmentId]);

  const deptConfig: DeptProjectConfig | null = useMemo(() => {
    return selectedDept?.module_configurations?.project_configuration || null;
  }, [selectedDept]);

  // Robustly normalize project types and workflow stages whether stored as string arrays or object arrays
  const normalizedTypes = useMemo(() => {
    if (!deptConfig?.project_types) return [];
    return deptConfig.project_types.map((pt: any) =>
      typeof pt === 'string'
        ? { key: pt.toLowerCase().replace(/[^a-z0-9]+/g, '_'), label: pt }
        : pt
    );
  }, [deptConfig]);

  const normalizedStages = useMemo(() => {
    if (!deptConfig?.workflow_stages) return [];
    return deptConfig.workflow_stages.map((st: any) =>
      typeof st === 'string'
        ? { key: st.toLowerCase().replace(/[^a-z0-9]+/g, '_'), label: st }
        : st
    );
  }, [deptConfig]);

  // Auto-update project types and workflow stages when selected department changes
  useEffect(() => {
    if (normalizedTypes.length > 0) {
      const firstType = normalizedTypes[0];
      setProjectType(firstType.key);
      setWorkflowStage(firstType.default_stage || normalizedStages[0]?.key || 'planning');
    } else {
      setProjectType('standard');
      setWorkflowStage('planning');
    }
    setCustomMetadata({});
  }, [normalizedTypes, normalizedStages]);

  const handleMetadataChange = (key: string, val: any) => {
    setCustomMetadata(prev => ({ ...prev, [key]: val }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !user) return;
    setSaving(true);
    setErrorMsg(null);
    setQuotaError(null);
    try {
      // Use the atomic department project creator RPC
      const { data, error } = await supabase.rpc('create_department_project', {
        p_title: title.trim(),
        p_description: description.trim() || null,
        p_priority: priority,
        p_cover_color: coverColor,
        p_status: 'active',
        p_due_date: dueDate ? new Date(dueDate).toISOString() : null,
        p_department_id: departmentId || null,
        p_org_id: orgId || null,
        p_project_type: projectType,
        p_workflow_stage: workflowStage,
        p_department_metadata: customMetadata,
      });

      if (error) throw error;

      const createdProj = data;
      if (createdProj?.id) {
        toast.success('Department project initialized successfully');
        navigate(`/projects/${createdProj.id}`);
      }
    } catch (e: any) {
      console.error('Failed to create project:', e);
      const msg = e.message || 'Failed to create project.';
      if (msg.includes('quota_exceeded')) {
        setQuotaError({
          message: msg.replace(/.*quota_exceeded:[^:]*:\s*/, ''),
          upgradeUrl: '/pricing',
        });
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 space-y-6 pb-12 font-sans select-none text-muted">
      <PageHeader
        title={
          selectedDept
            ? `New ${selectedDept.name} project`
            : "New project"
        }
        breadcrumbs={[
          { label: 'Projects', href: '/projects' },
          { label: 'New project' }
        ]}
        description={
          selectedDept
            ? `The project will belong to ${selectedDept.name} and use its project types and stages.`
            : "Give it a name, a priority and an optional deadline. You can add tasks next."
        }
        actions={
          <button
            onClick={() => navigate('/projects')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-hover hover:bg-hover text-muted hover:text-main border border-divider text-xs transition-colors cursor-pointer"
          >
            <ArrowLeft size={13} />
            <span>Cancel</span>
          </button>
        }
      />

      {quotaError && (
        <div className="max-w-2xl p-4 bg-warning/10 border border-warning/30 rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-warning">
          <div className="space-y-1">
            <div className="font-semibold text-warning flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-warning animate-pulse" />
              <span>Active Project Quota Reached</span>
            </div>
            <p className="text-main">{quotaError.message}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => navigate('/pricing')}
              className="btn btn-primary btn-sm"
            >
              Upgrade at /pricing →
            </button>
            <button
              onClick={() => setQuotaError(null)}
              className="px-2 py-1.5 rounded hover:bg-surface-2 text-muted hover:text-main"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="bg-danger/10 border border-danger/20 rounded p-3 text-xs text-danger">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleCreate} className="max-w-2xl bg-card-bg border border-divider rounded-lg p-5 sm:p-6 space-y-5">
        {/* Department Selection (Locked for employees, selectable for leadership) */}
        {orgId && departments.length > 0 && (
          <div>
            <label htmlFor="newproject-assigned-department" className="text-2xs font-medium text-muted block mb-1.5 flex items-center gap-1.5">
              <Building2 size={12} className="text-muted" />
              <span>Assigned Department</span>
              {!hasOrgOversight && assignedDepartmentId && (
                <span className="text-2xs text-accent normal-case font-normal">(Locked to your assigned workspace)</span>
              )}
            </label>
            {(!hasOrgOversight && assignedDepartmentId) ? (
              <div className="w-full bg-surface border border-divider rounded px-3.5 py-2 text-xs text-main flex items-center gap-2">
                <span 
                  className="w-2 h-2 rounded-full" 
                  style={{ backgroundColor: selectedDept?.color || 'rgb(var(--c-accent))' }} 
                />
                <span className="font-semibold">{selectedDept?.name || 'Department'}</span>
              </div>
            ) : (
              <select id="newproject-assigned-department"
                value={departmentId}
                onChange={e => setDepartmentId(e.target.value)}
                className="w-full bg-app border border-divider focus:border-accent/50 rounded px-3 py-2 text-xs text-main focus:outline-none transition-colors"
              >
                {departments.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            )}
          </div>
        )}

        {/* Project Title */}
        <div>
          <label htmlFor="newproject-project-name" className="text-2xs font-medium text-muted block mb-1.5">
            Project name <span className="text-accent">*</span>
          </label>
          <input id="newproject-project-name"
            type="text"
            required
            placeholder={
              selectedDept?.name?.toLowerCase().includes('software')
                ? "e.g. Next-Gen Mobile App Architecture Overhaul"
                : selectedDept?.name?.toLowerCase().includes('marketing')
                ? "e.g. Q4 Global Brand Awareness & Lead Generation Campaign"
                : selectedDept?.name?.toLowerCase().includes('finance')
                ? "e.g. Annual Fiscal Audit & Budget Allocation FY27"
                : "e.g. Strategic Operational Initiative"
            }
            value={title}
            onChange={e => setTitle(e.target.value)}
            className="w-full bg-app border border-divider focus:border-accent/50 rounded px-3.5 py-2 text-xs text-main placeholder-muted focus:outline-none transition-colors"
          />
        </div>

        {/* Department-Specific Project Type */}
        {normalizedTypes.length > 0 && (
          <div>
            <label className="text-2xs font-medium text-muted block mb-1.5 flex items-center gap-1.5">
              <Layers size={12} className="text-muted" />
              <span>Department Project Type</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {normalizedTypes.map(pt => (
                <div
                  key={pt.key}
                  onClick={() => {
                    setProjectType(pt.key);
                    if (pt.default_stage) setWorkflowStage(pt.default_stage);
                  }}
                  className={`p-2.5 rounded border text-xs cursor-pointer transition-all ${
 projectType === pt.key
                      ? 'border-accent bg-accent/10 text-main'
                      : 'border-divider bg-surface hover:border-divider/80 text-muted'
                  }`}
                >
                  <div className="font-semibold text-main">{pt.label}</div>
                  {pt.description && (
                    <div className="text-2xs text-muted mt-0.5 line-clamp-1">{pt.description}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Department-Specific Workflow Stage */}
        {normalizedStages.length > 0 && (
          <div>
            <label htmlFor="newproject-initial-workflow-stage" className="text-2xs font-medium text-muted block mb-1.5 flex items-center gap-1.5">
              <Clock size={12} className="text-muted" />
              <span>Initial Workflow Stage</span>
            </label>
            <select id="newproject-initial-workflow-stage"
              value={workflowStage}
              onChange={e => setWorkflowStage(e.target.value)}
              className="w-full bg-app border border-divider focus:border-accent/50 rounded px-3 py-2 text-xs text-main focus:outline-none transition-colors capitalize"
            >
              {normalizedStages.map(st => (
                <option key={st.key} value={st.key}>{st.label}</option>
              ))}
            </select>
          </div>
        )}

        {/* Department-Specific Custom Fields */}
        {deptConfig?.custom_fields && deptConfig.custom_fields.length > 0 && (
          <div className="p-3.5 rounded-lg border border-divider bg-surface/50 space-y-3">
            <div className="text-2xs font-medium text-muted flex items-center gap-1.5">
              <Sparkles size={12} className="text-accent" />
              <span>{selectedDept?.name} Operational Attributes</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {deptConfig.custom_fields.map(cf => (
                <div key={cf.key}>
                  <label className="text-2xs text-muted block mb-1">
                    {cf.label} {cf.required && <span className="text-accent">*</span>}
                  </label>
                  <input
                    type={cf.type || 'text'}
                    required={cf.required}
                    placeholder={cf.placeholder || `Enter ${cf.label.toLowerCase()}`}
                    value={customMetadata[cf.key] || ''}
                    onChange={e => handleMetadataChange(cf.key, e.target.value)}
                    className="w-full bg-app border border-divider focus:border-accent/50 rounded px-3 py-1.5 text-xs text-main placeholder-muted focus:outline-none transition-colors"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Scope & Specifications */}
        <div>
          <label htmlFor="newproject-description" className="text-2xs font-medium text-muted block mb-1.5">
            Description
          </label>
          <textarea id="newproject-description"
            rows={3}
            placeholder="What is this project for, and what does done look like?"
            value={description}
            onChange={e => setDescription(e.target.value)}
            className="w-full bg-app border border-divider focus:border-accent/50 rounded px-3.5 py-2 text-xs text-main placeholder-muted focus:outline-none transition-colors resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="newproject-priority" className="text-2xs font-medium text-muted block mb-1.5">
              Priority
            </label>
            <select id="newproject-priority"
              value={priority}
              onChange={e => setPriority(e.target.value as any)}
              className="w-full bg-app border border-divider focus:border-accent/50 rounded px-3 py-2 text-xs text-main focus:outline-none transition-colors"
            >
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
              <option value="critical">Critical Priority</option>
            </select>
          </div>

          <div>
            <label htmlFor="newproject-target-deadline" className="text-2xs font-medium text-muted block mb-1.5">
              Target Deadline
            </label>
            <input id="newproject-target-deadline"
              type="date"
              value={dueDate}
              onChange={e => setDueDate(e.target.value)}
              className="w-full bg-app border border-divider focus:border-accent/50 rounded px-3 py-2 text-xs text-main focus:outline-none transition-colors"
            />
          </div>
        </div>

        <div>
          <label className="text-2xs font-medium text-muted block mb-1.5">
            Colour
          </label>
          <div className="flex gap-2 flex-wrap pt-1">
            {COVER_COLORS.map(c => (
              <button aria-label={`Colour ${c}`}
                key={c}
                type="button"
                onClick={() => setCoverColor(c)}
                className={`w-6 h-6 rounded-[2px] transition-all ${coverColor === c ? 'ring-2 ring-main ring-offset-2 ring-offset-surface' : 'opacity-60 hover:opacity-100'}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-divider">
          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="px-4 py-2 bg-hover hover:bg-hover text-muted text-xs font-medium rounded border border-divider transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || !title.trim()}
            className="btn btn-primary"
          >
            <Save size={13} />
            <span>{saving ? 'Creating…' : 'Create project'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
