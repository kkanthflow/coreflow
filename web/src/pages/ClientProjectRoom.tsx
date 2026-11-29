import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Layers, ShieldCheck, Award, GitBranch, ArrowLeft, Clock, HelpCircle, Check
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { causalityApi } from '../lib/causalityApi';
import WhyModal, { type WhyType } from '../components/causality/WhyModal';
import ProjectDnaModal from '../components/causality/ProjectDnaModal';
import ProofModeModal from '../components/causality/ProofModeModal';
import ChangeRequestModal from '../components/causality/ChangeRequestModal';
import { fmtDate } from '../lib/dates';
import { StatusSignal } from '../components/ui/ObsidianPrimitives';
import ConfirmModal from '../components/ConfirmModal';
import { toast } from '../components/ui/Toast';

export default function ClientProjectRoom() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [project, setProject] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'journey' | 'changes' | 'approvals' | 'proof' | 'passport'>('overview');

  // Causality Engine Modals
  const [isWhyOpen, setIsWhyOpen] = useState(false);
  const [whyType, setWhyType] = useState<WhyType>('delivery');
  const [isDnaOpen, setIsDnaOpen] = useState(false);
  const [isProofOpen, setIsProofOpen] = useState(false);
  const [isCROpen, setIsCROpen] = useState(false);

  // Causality State
  const [deliveryData, setDeliveryData] = useState<any>(null);
  const [costData, setCostData] = useState<any>(null);
  const [progressData, setProgressData] = useState<any>(null);
  const [scopeData, setScopeData] = useState<any>(null);
  const [respData, setRespData] = useState<any>(null);
  const [pendingCRs, setPendingCRs] = useState<any[]>([]);

  const [clientAccess, setClientAccess] = useState<any>(null);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [confirmSeal, setConfirmSeal] = useState(false);

  const fetchRoomData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();

      // 1. Fetch Project
      const { data: pData, error: pErr } = await supabase
        .from('projects')
        .select('*, owner:owner_id(full_name, email), tasks(*), project_milestones(*)')
        .eq('id', id)
        .single();

      if (pErr) throw pErr;
      setProject(pData);

      // 2. Check if current user is an explicit Client Contact vs an Internal Team Member previewing
      if (user) {
        const { data: ca } = await supabase
          .from('project_client_access')
          .select('*')
          .eq('project_id', id)
          .eq('user_id', user.id)
          .eq('status', 'active')
          .maybeSingle();

        setClientAccess(ca);
        // If user is not in project_client_access, they are viewing via internal permissions (Preview Mode)
        setIsPreviewMode(!ca);
      }

      // 3. Fetch Deterministic Causality Summaries
      const [dRes, cRes, pRes, sRes, rRes] = await Promise.all([
        causalityApi.getWhyDelivery(id).catch(() => null),
        causalityApi.getWhyCost(id).catch(() => null),
        causalityApi.getWhyProgress(id).catch(() => null),
        causalityApi.getWhyScope(id).catch(() => null),
        causalityApi.getResponsibility(id).catch(() => null),
      ]);

      setDeliveryData(dRes);
      setCostData(cRes);
      setProgressData(pRes);
      setScopeData(sRes);
      setRespData(rRes);

      // 4. Fetch Pending Change Requests
      const { data: crs } = await supabase
        .from('project_change_requests')
        .select('*')
        .eq('project_id', id)
        .order('created_at', { ascending: false });

      setPendingCRs(crs || []);
    } catch (err) {
      console.error('Failed to load Client Project Room:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoomData();
  }, [id]);

  const handleDecision = async (crId: string, decision: 'accepted' | 'rejected') => {
    if (isPreviewMode) {
      toast.info('Decisions are turned off in the client preview.');
      return;
    }
    try {
      await causalityApi.decideChangeRequest(crId, decision, `Client decided: ${decision}`);
      fetchRoomData();
    } catch (err) {
      console.error('Decision error:', err);
      toast.error('The decision couldn’t be saved. Try again.');
    }
  };

  const handleSeal = async () => {
    if (!id) return;
    if (isPreviewMode) {
      toast.info('Signing is turned off in the client preview.');
      return;
    }
    setConfirmSeal(false);
    try {
      await causalityApi.sealProject(id, 'Client signed final project acceptance.');
      fetchRoomData();
      setActiveTab('passport');
    } catch (err) {
      console.error('Seal error:', err);
      toast.error('Final acceptance couldn’t be signed. Try again.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="text-center py-24 font-sans select-none space-y-4">
        <h1 className="text-base font-semibold text-main">Project not available</h1>
        <p className="text-muted text-sm max-w-md mx-auto">
          It may have been deleted, or you don’t have access to it. Ask a project owner to add you if you need it.
        </p>
        <button
          onClick={() => navigate('/projects')}
          className="btn btn-primary"
        >
          Back to projects
        </button>
      </div>
    );
  }

  const isSealed = project.status === 'completed';
  const heldByClient = respData?.held_by === 'CLIENT';
  const fmtShort = (d?: string | null) => (d ? fmtDate(d, 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : null);
  const openWhy = (t: WhyType) => { setWhyType(t); setIsWhyOpen(true); };

  const figures: { label: string; value: string; sub: string; why: WhyType; whyLabel: string }[] = [
    {
      label: 'Progress',
      value: `${progressData?.overallProgress || 0}%`,
      sub: `${progressData?.completedTasks || 0} of ${progressData?.totalTasks || 0} deliverables done`,
      why: 'progress',
      whyLabel: 'How this is calculated',
    },
    {
      label: 'Committed delivery',
      value: fmtShort(deliveryData?.currentDeliveryDate) || 'Not set',
      sub: `Baseline ${fmtShort(deliveryData?.baselineDate) || '—'}`,
      why: 'delivery',
      whyLabel: 'Why this date',
    },
    {
      label: 'Project value',
      value: `₹${Number(costData?.currentCost || 0).toLocaleString('en-IN')}`,
      sub:
        costData?.totalCostDelta !== undefined && costData?.totalCostDelta !== 0
          ? `${costData.totalCostDelta > 0 ? '+' : '−'}₹${Math.abs(costData.totalCostDelta).toLocaleString('en-IN')} from approved changes`
          : 'Matches the baseline',
      why: 'cost',
      whyLabel: 'Why this value',
    },
    {
      label: 'Scope',
      value: `${scopeData?.currentScopeCount ?? (progressData?.totalTasks || 0)} deliverables`,
      sub: `Baseline ${scopeData?.baselineScopeCount ?? (progressData?.totalTasks || 0)}`,
      why: 'scope',
      whyLabel: 'Why this scope',
    },
  ];

  return (
    <div className="flex-1 space-y-6 pb-16 text-main">
      {/* Preview notice */}
      {isPreviewMode && (
        <div className="px-4 py-3 rounded-lg border border-line bg-surface-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-main flex items-start gap-2.5">
            <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-warning shrink-0" aria-hidden />
            <span>
              <strong className="font-medium">Client view preview.</strong>{' '}
              <span className="text-muted">This is what your client sees. Approval and decision controls are turned off.</span>
            </span>
          </p>
          <button type="button" onClick={() => navigate(`/projects/${project.id}`)} className="btn btn-secondary btn-sm self-start sm:self-auto">
            <ArrowLeft size={14} aria-hidden /> Back to the project
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs text-muted flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{isSealed ? 'Sealed project' : 'Client project room'}</span>
            <span aria-hidden className="text-faint">·</span>
            <span className="tabular-nums">CF-PRJ-{project.id.slice(0, 6)}</span>
            {clientAccess && (
              <>
                <span aria-hidden className="text-faint">·</span>
                <span className="capitalize">{(clientAccess.access_role || 'client').replace(/_/g, ' ')} access</span>
              </>
            )}
          </p>
          <h1 className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight">{project.title}</h1>
          {project.description && <p className="mt-1 text-sm text-muted max-w-2xl">{project.description}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => openWhy('delivery')} className="btn btn-secondary btn-sm">
            <HelpCircle size={14} aria-hidden /> Why did this change?
          </button>
          <button type="button" onClick={() => setIsDnaOpen(true)} className="btn btn-secondary btn-sm">
            <Layers size={14} aria-hidden /> Event history
          </button>
          <button type="button" onClick={() => setIsProofOpen(true)} className="btn btn-secondary btn-sm">
            <ShieldCheck size={14} aria-hidden /> Receipts
          </button>
          {!isPreviewMode && (
            <button type="button" onClick={() => navigate(`/projects/${project.id}`)} className="btn btn-ghost btn-sm">
              <ArrowLeft size={14} aria-hidden /> Project
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div role="tablist" aria-label="Project room sections" className="flex border-b border-line gap-1 overflow-x-auto min-w-0">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'journey', label: 'Milestones' },
          { id: 'changes', label: `Change requests${pendingCRs.length ? ` (${pendingCRs.length})` : ''}` },
          { id: 'proof', label: 'Proof and receipts' },
          ...(isSealed ? [{ id: 'passport', label: 'Handover record' }] : []),
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`-mb-px px-3 h-10 text-sm whitespace-nowrap border-b-2 transition-colors ${
 activeTab === tab.id ? 'border-accent text-main font-medium' : 'border-transparent text-muted hover:text-main'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── 1. OVERVIEW TAB ── */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Responsibility clock */}
          <div className="rounded-xl border border-line bg-surface px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Clock size={18} className="text-muted shrink-0" aria-hidden />
              <div className="min-w-0">
                <p className="text-xs text-muted">Waiting on</p>
                <p className="text-sm font-medium flex flex-wrap items-center gap-x-2">
                  <span className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${heldByClient ? 'bg-ledger' : 'bg-accent'}`} aria-hidden />
                    {heldByClient ? 'The client' : 'The project team'}
                  </span>
                  {respData?.durationFormatted && (
                    <span className="text-muted font-normal tabular-nums">for {respData.durationFormatted}</span>
                  )}
                </p>
              </div>
            </div>
            <p className="text-sm text-muted sm:text-right">{respData?.action_item || 'Work in progress'}</p>
          </div>

          {/* Key figures, each explainable */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-line border border-line rounded-xl overflow-hidden">
            {figures.map((f) => (
              <div key={f.label} className="bg-surface p-4 flex flex-col">
                <dt className="text-xs text-muted">{f.label}</dt>
                <dd className="mt-1 text-xl font-semibold tracking-tight tabular-nums">{f.value}</dd>
                <dd className="mt-0.5 text-xs text-muted">{f.sub}</dd>
                <dd className="mt-3 pt-3 border-t border-line">
                  <button type="button" onClick={() => openWhy(f.why)} className="text-xs font-medium text-accent hover:underline underline-offset-2">
                    {f.whyLabel}
                  </button>
                </dd>
              </div>
            ))}
          </dl>

          {/* Final acceptance */}
          {!isSealed && (
            <div className="rounded-xl border border-line bg-surface p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold">Ready to sign off?</h2>
                <p className="mt-0.5 text-sm text-muted max-w-xl">
                  Signing final acceptance seals the project and creates a handover record with its own receipt.
                </p>
              </div>
              <button type="button" onClick={() => setConfirmSeal(true)} className="btn btn-primary shrink-0">
                <Award size={15} aria-hidden /> Sign final acceptance
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── 2. MILESTONES TAB ── */}
      {activeTab === 'journey' && (
        <div className="rounded-xl border border-line bg-surface p-5">
          {project.project_milestones && project.project_milestones.length > 0 ? (
            <ol className="relative">
              {project.project_milestones.map((m: any, idx: number, arr: any[]) => (
                <li key={m.id} className="relative flex gap-4 pb-5 last:pb-0">
                  {idx < arr.length - 1 && <span aria-hidden className="absolute left-[11px] top-7 bottom-0 w-px bg-line" />}
                  <span
                    className={`relative mt-0.5 w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-2xs font-semibold ${
 m.completed ? 'bg-success text-surface' : 'bg-surface border border-line-strong text-muted'
                    }`}
                  >
                    {m.completed ? <Check size={13} aria-hidden /> : idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <h3 className="text-sm font-medium">{m.title}</h3>
                      <span className="text-xs text-muted tabular-nums">
                        {m.due_date ? `Due ${fmtDate(m.due_date, 'en-GB', { day: 'numeric', month: 'short' })}` : 'No due date'}
                      </span>
                    </div>
                    {m.description && <p className="mt-0.5 text-sm text-muted">{m.description}</p>}
                    <p className="mt-1 text-xs text-muted">{m.completed ? 'Completed' : 'In progress'}</p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="py-6 text-center text-sm text-muted">No milestones have been added to this project yet.</p>
          )}
        </div>
      )}

      {/* ── 3. CHANGE REQUESTS TAB ── */}
      {activeTab === 'changes' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-muted">Each change shows its cost, schedule and scope impact before anyone decides.</p>
            <button type="button" onClick={() => setIsCROpen(true)} className="btn btn-primary btn-sm self-start sm:self-auto">
              <GitBranch size={14} aria-hidden /> Propose a change
            </button>
          </div>

          {pendingCRs.length > 0 ? (
            <ul className="space-y-3">
              {pendingCRs.map((cr) => (
                <li key={cr.id} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-muted tabular-nums">{cr.cr_code}</p>
                      <h3 className="text-sm font-semibold">{cr.title}</h3>
                    </div>
                    <StatusSignal
                      status={cr.status === 'accepted' ? 'completed' : cr.status === 'rejected' ? 'overdue' : 'pending'}
                      label={cr.status === 'accepted' ? 'Accepted' : cr.status === 'rejected' ? 'Declined' : 'Awaiting decision'}
                    />
                  </div>

                  {cr.description && <p className="mt-2 text-sm text-muted">{cr.description}</p>}

                  <dl className="mt-4 grid grid-cols-3 gap-px bg-line border border-line rounded-lg overflow-hidden text-sm">
                    {[
                      ['Cost', `${cr.cost_impact >= 0 ? '+' : '−'}₹${Math.abs(Number(cr.cost_impact) || 0).toLocaleString('en-IN')}`],
                      ['Schedule', `${cr.schedule_impact_days >= 0 ? '+' : ''}${cr.schedule_impact_days} days`],
                      ['Scope', `${cr.scope_impact_count >= 0 ? '+' : ''}${cr.scope_impact_count} deliverables`],
                    ].map(([k, v]) => (
                      <div key={k} className="bg-bg/50 px-3 py-2.5 min-w-0">
                        <dt className="text-xs text-muted">{k}</dt>
                        <dd className="font-medium tabular-nums truncate">{v}</dd>
                      </div>
                    ))}
                  </dl>

                  {cr.status === 'pending' && (
                    <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
                      <button type="button" onClick={() => handleDecision(cr.id, 'rejected')} className="btn btn-secondary btn-sm">
                        Decline
                      </button>
                      <button type="button" onClick={() => handleDecision(cr.id, 'accepted')} className="btn btn-primary btn-sm">
                        Accept and update the commitment
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-xl border border-dashed border-line-strong p-8 text-center">
              <p className="text-sm font-medium">No change requests</p>
              <p className="mt-1 text-sm text-muted">The project still matches the scope agreed in its first commitment.</p>
            </div>
          )}
        </div>
      )}

      {/* ── 4. PROOF & RECEIPTS TAB ── */}
      {activeTab === 'proof' && (
        <div className="rounded-xl border border-line bg-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold">Proof and receipts</h2>
            <p className="mt-1 text-sm text-muted max-w-2xl leading-relaxed">
              Client approvals, scope changes and the final handover each create a receipt with its own code (for example
              AV-PR-00291), stored with this project alongside completed tasks, milestones and evidence files.
            </p>
          </div>
          <button type="button" onClick={() => setIsProofOpen(true)} className="btn btn-secondary btn-sm shrink-0 self-start sm:self-auto">
            <ShieldCheck size={14} aria-hidden /> View receipts
          </button>
        </div>
      )}

      {/* ── 5. HANDOVER RECORD (sealed projects) ── */}
      {activeTab === 'passport' && isSealed && (
        <div className="rounded-xl border border-line bg-surface p-5 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs text-muted">Handover record</p>
              <h2 className="text-lg font-semibold tracking-tight">Final acceptance signed</h2>
              <p className="mt-1 text-sm text-muted">The project is sealed. Its receipts and history stay available here.</p>
            </div>
            <StatusSignal status="completed" label="Sealed" />
          </div>
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-line border border-line rounded-lg overflow-hidden">
            {figures.slice(0, 3).map((f) => (
              <div key={f.label} className="bg-bg/50 p-4">
                <dt className="text-xs text-muted">{f.label}</dt>
                <dd className="mt-1 text-base font-semibold tabular-nums">{f.value}</dd>
                <dd className="text-xs text-muted">{f.sub}</dd>
              </div>
            ))}
          </dl>
          <button type="button" onClick={() => setIsProofOpen(true)} className="btn btn-secondary btn-sm">
            <ShieldCheck size={14} aria-hidden /> View handover receipt
          </button>
        </div>
      )}

      <ConfirmModal
        isOpen={confirmSeal}
        title="Sign final acceptance?"
        message="This seals the project and creates its handover receipt. Make sure every deliverable has been received."
        confirmText="Sign and seal"
        onConfirm={handleSeal}
        onCancel={() => setConfirmSeal(false)}
      />

      {/* Causality Modals */}
      <WhyModal
        isOpen={isWhyOpen}
        onClose={() => setIsWhyOpen(false)}
        projectId={project.id}
        projectTitle={project.title}
        initialType={whyType}
        onOpenDNA={() => { setIsWhyOpen(false); setIsDnaOpen(true); }}
        onOpenProof={() => { setIsWhyOpen(false); setIsProofOpen(true); }}
      />

      <ProjectDnaModal
        isOpen={isDnaOpen}
        onClose={() => setIsDnaOpen(false)}
        projectId={project.id}
        projectTitle={project.title}
      />

      <ProofModeModal
        isOpen={isProofOpen}
        onClose={() => setIsProofOpen(false)}
        projectId={project.id}
        projectTitle={project.title}
      />

      <ChangeRequestModal
        isOpen={isCROpen}
        onClose={() => setIsCROpen(false)}
        projectId={project.id}
        onCreated={() => fetchRoomData()}
      />
    </div>
  );
}
