import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Calendar, Banknote, Activity, Layers, X,
  CheckCircle2, AlertCircle, ShieldCheck
} from 'lucide-react';
import { causalityApi } from '../../lib/causalityApi';
import { fmtDate } from '../../lib/dates';

export type WhyType = 'delivery' | 'cost' | 'progress' | 'scope';

interface WhyModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  initialType?: WhyType;
  projectTitle?: string;
  onOpenDNA?: () => void;
  onOpenProof?: () => void;
}

export default function WhyModal({
  isOpen,
  onClose,
  projectId,
  initialType = 'delivery',
  projectTitle = 'Project Initiative',
  onOpenDNA,
  onOpenProof,
}: WhyModalProps) {
  const [activeTab, setActiveTab] = useState<WhyType>(initialType);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialType);
    }
  }, [isOpen, initialType]);

  useEffect(() => {
    if (!isOpen || !projectId) return;

    let isMounted = true;
    setLoading(true);
    setError(null);

    const loadData = async () => {
      try {
        let res: any;
        if (activeTab === 'delivery') {
          res = await causalityApi.getWhyDelivery(projectId);
        } else if (activeTab === 'cost') {
          res = await causalityApi.getWhyCost(projectId);
        } else if (activeTab === 'progress') {
          res = await causalityApi.getWhyProgress(projectId);
        } else if (activeTab === 'scope') {
          res = await causalityApi.getWhyScope(projectId);
        }

        if (isMounted) {
          setData(res);
          setLoading(false);
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err.message || 'This explanation couldn’t be loaded.');
          setLoading(false);
        }
      }
    };

    loadData();
    return () => { isMounted = false; };
  }, [isOpen, projectId, activeTab]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-scrim/80 backdrop-blur-md animate-fade-in">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-2xl bg-card-bg border border-divider rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] text-main select-none"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-divider bg-card-bg flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/30 flex items-center justify-center text-accent font-semibold text-xs">
              ?
            </div>
            <div>
              <h2 className="text-base font-semibold text-main tracking-tight flex items-center gap-2">
                Why this changed
              </h2>
              <p className="text-xs text-muted truncate max-w-md">{projectTitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-ink/[0.06] text-muted hover:text-main transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-divider bg-app px-4 pt-2 gap-2">
          <button
            onClick={() => setActiveTab('delivery')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-t-lg transition-colors border-b-2 ${
 activeTab === 'delivery'
                ? 'border-accent text-accent bg-ink/[0.03]'
                : 'border-transparent text-muted hover:text-main'
            }`}
          >
            <Calendar size={13} />
            <span>Delivery</span>
          </button>
          <button
            onClick={() => setActiveTab('cost')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-t-lg transition-colors border-b-2 ${
 activeTab === 'cost'
                ? 'border-accent text-accent bg-ink/[0.03]'
                : 'border-transparent text-muted hover:text-main'
            }`}
          >
            <Banknote size={13} />
            <span>Cost</span>
          </button>
          <button
            onClick={() => setActiveTab('progress')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-t-lg transition-colors border-b-2 ${
 activeTab === 'progress'
                ? 'border-accent text-accent bg-ink/[0.03]'
                : 'border-transparent text-muted hover:text-main'
            }`}
          >
            <Activity size={13} />
            <span>Progress</span>
          </button>
          <button
            onClick={() => setActiveTab('scope')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-t-lg transition-colors border-b-2 ${
 activeTab === 'scope'
                ? 'border-accent text-accent bg-ink/[0.03]'
                : 'border-transparent text-muted hover:text-main'
            }`}
          >
            <Layers size={13} />
            <span>Scope</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center space-y-3">
              <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-muted tabular-nums">Loading the project record…</p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-lg bg-danger/10 border border-danger/20 text-danger text-xs flex items-start gap-2.5">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Calculation Error</p>
                <p className="text-muted mt-0.5">{error}</p>
              </div>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {/* ── 1. WHY DELIVERY ── */}
              {activeTab === 'delivery' && (
                <motion.div
                  key="tab-delivery"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="space-y-4"
                >
                  <div className="flex items-center justify-between bg-hover p-3.5 rounded-lg border border-divider">
                    <div>
                      <span className="text-2xs text-muted block">Target Delivery</span>
                      <span className="text-lg font-semibold text-main tracking-tight">
                        {data?.currentDeliveryDate ? fmtDate(data.currentDeliveryDate, 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Pending'}
                      </span>
                    </div>
                    {data?.totalScheduleDeltaDays !== 0 && (
                      <span className="px-2.5 py-1 rounded bg-accent/10 text-accent text-xs tabular-nums font-semibold border border-accent/20">
                        {data?.totalScheduleDeltaDays > 0 ? `+${data.totalScheduleDeltaDays}` : data.totalScheduleDeltaDays} Days Adjusted
                      </span>
                    )}
                  </div>

                  {/* Causal Chain */}
                  <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-gradient-to-b before:from-line-strong before:via-accent before:to-success">
                    {/* Baseline Step */}
                    <div className="relative flex items-start gap-3">
                      <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-hover border-2 border-line-strong flex items-center justify-center text-2xs tabular-nums">
                        0
                      </div>
                      <div className="flex-1 bg-hover border border-divider p-3 rounded-lg">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-muted">Original Baseline Commitment</span>
                          <span className="text-2xs tabular-nums text-muted">
                            {data?.baselineDate ? fmtDate(data.baselineDate, 'en-GB', { day: 'numeric', month: 'short' }) : '—'}
                          </span>
                        </div>
                        <p className="text-2xs text-muted mt-1">Contractual start date and initial agreed milestone trajectory.</p>
                      </div>
                    </div>

                    {/* Change Request Adjustments */}
                    {data?.adjustments && data.adjustments.length > 0 ? (
                      data.adjustments.map((adj: any, idx: number) => (
                        <div key={adj.id} className="relative flex items-start gap-3">
                          <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-hover border-2 border-accent flex items-center justify-center text-2xs tabular-nums text-accent">
                            {idx + 1}
                          </div>
                          <div className="flex-1 bg-hover border border-accent/20 p-3 rounded-lg hover:border-accent/40 transition-colors">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-main flex items-center gap-1.5">
                                <span className="tabular-nums text-accent">{adj.code}</span>
                                {adj.title}
                              </span>
                              <span className="text-xs tabular-nums font-semibold text-accent">{adj.impact}</span>
                            </div>
                            <p className="text-2xs text-muted mt-1">{adj.reason || 'Approved change request impact.'}</p>
                            <div className="mt-2 flex items-center justify-between text-2xs tabular-nums text-muted">
                              <span>Requested by: {adj.requestedBy?.toUpperCase()}</span>
                              <span>Approved {adj.approvedAt ? fmtDate(adj.approvedAt, 'en-GB', { day: 'numeric', month: 'short' }) : ''}</span>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-xs text-muted py-1 italic">
                        No accepted schedule adjustments recorded. Project matches original baseline.
                      </div>
                    )}

                    {/* Current Committed Step */}
                    <div className="relative flex items-start gap-3">
                      <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-hover border-2 border-success flex items-center justify-center text-2xs text-success">
                        ✓
                      </div>
                      <div className="flex-1 bg-success/5 border border-success/20 p-3 rounded-lg">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-success">Current Committed Delivery</span>
                          <span className="text-xs tabular-nums font-semibold text-success">
                            {data?.currentDeliveryDate ? fmtDate(data.currentDeliveryDate, 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ── 2. WHY COST ── */}
              {activeTab === 'cost' && (
                <motion.div
                  key="tab-cost"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="space-y-4"
                >
                  <div className="flex items-center justify-between bg-hover p-3.5 rounded-lg border border-divider">
                    <div>
                      <span className="text-2xs text-muted block">Current Project Value</span>
                      <span className="text-xl font-semibold text-main tracking-tight tabular-nums">
                        ₹{Number(data?.currentCost || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                    {data?.totalCostDelta !== 0 && (
                      <span className="px-2.5 py-1 rounded bg-accent/10 text-accent text-xs tabular-nums font-semibold border border-accent/20">
                        {data?.totalCostDelta > 0 ? `+₹${data.totalCostDelta.toLocaleString('en-IN')}` : `-₹${Math.abs(data.totalCostDelta).toLocaleString('en-IN')}`}
                      </span>
                    )}
                  </div>

                  {/* Step Breakdown */}
                  <div className="space-y-2.5">
                    <div className="p-3 bg-hover border border-divider rounded-lg flex items-center justify-between">
                      <div>
                        <span className="text-xs font-semibold text-muted">Baseline Commitment (V1)</span>
                        <span className="text-2xs tabular-nums text-muted block">Initial contract estimate</span>
                      </div>
                      <span className="text-xs tabular-nums font-semibold text-muted">
                        ₹{Number(data?.baselineCost || 0).toLocaleString('en-IN')}
                      </span>
                    </div>

                    {data?.costSteps && data.costSteps.length > 0 ? (
                      data.costSteps.map((step: any) => (
                        <div key={step.id} className="p-3 bg-hover border border-divider rounded-lg flex items-center justify-between">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-2xs tabular-nums px-1.5 py-0.5 rounded bg-accent/10 text-accent border border-accent/20 font-semibold">
                                {step.code}
                              </span>
                              <span className="text-xs font-medium text-main">{step.title}</span>
                            </div>
                            {step.reason && <span className="text-2xs text-muted block mt-0.5">{step.reason}</span>}
                          </div>
                          <span className={`text-xs tabular-nums font-semibold ${step.costDelta >= 0 ? 'text-accent' : 'text-success'}`}>
                            {step.formattedDelta}
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="text-xs text-muted py-1 italic">
                        No accepted cost modifications. Value matches Commitment V1.
                      </div>
                    )}

                    <div className="p-3 bg-success/5 border border-success/20 rounded-lg flex items-center justify-between">
                      <span className="text-xs font-semibold text-success">Total Validated Current Value</span>
                      <span className="text-xs tabular-nums font-semibold text-success">
                        ₹{Number(data?.currentCost || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ── 3. WHY PROGRESS ── */}
              {activeTab === 'progress' && (
                <motion.div
                  key="tab-progress"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="space-y-4"
                >
                  <div className="flex items-center justify-between bg-hover p-3.5 rounded-lg border border-divider">
                    <div>
                      <span className="text-2xs text-muted block">Weighted progress</span>
                      <span className="text-2xl font-semibold text-accent tracking-tight tabular-nums">
                        {data?.overallProgress}%
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-2xs text-muted block">Deliverables Completed</span>
                      <span className="text-xs tabular-nums text-muted font-semibold">
                        {data?.completedTasks} / {data?.totalTasks} Tasks Done
                      </span>
                    </div>
                  </div>

                  {/* Weighted Milestones Breakdown */}
                  <div className="space-y-3">
                    {data?.breakdown?.map((stage: any) => (
                      <div key={stage.id} className="p-3.5 bg-hover border border-divider rounded-lg space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-main">{stage.title}</span>
                            <span className="text-2xs tabular-nums px-1.5 py-0.5 rounded bg-ink/[0.04] text-muted">
                              Weight: {stage.weight}%
                            </span>
                          </div>
                          <span className="text-xs tabular-nums font-semibold text-muted">{stage.progress}%</span>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full h-1.5 bg-ink/[0.06] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-accent transition-all duration-500"
                            style={{ width: `${stage.progress}%` }}
                          />
                        </div>

                        {/* Task List under Milestone */}
                        {stage.tasks && stage.tasks.length > 0 && (
                          <div className="pt-2 border-t border-divider space-y-1">
                            {stage.tasks.map((t: any) => (
                              <div key={t.id} className="flex items-center justify-between text-2xs text-muted">
                                <span className="flex items-center gap-1.5 truncate max-w-sm">
                                  {t.status === 'done' ? (
                                    <CheckCircle2 size={12} className="text-success shrink-0" />
                                  ) : (
                                    <span className="w-2.5 h-2.5 rounded-full border border-line-strong shrink-0 inline-block" />
                                  )}
                                  <span className={t.status === 'done' ? 'line-through text-muted' : 'text-muted'}>
                                    {t.title}
                                  </span>
                                </span>
                                <span className="text-2xs text-muted">{t.status}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* ── 4. WHY SCOPE ── */}
              {activeTab === 'scope' && (
                <motion.div
                  key="tab-scope"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="space-y-4"
                >
                  <div className="flex items-center justify-between bg-hover p-3.5 rounded-lg border border-divider">
                    <div>
                      <span className="text-2xs text-muted block">Scope Evolution</span>
                      <span className="text-lg font-semibold text-main tracking-tight">
                        {data?.currentScopeCount} Total Deliverables
                      </span>
                    </div>
                    <span className="text-xs tabular-nums text-muted">
                      Original: {data?.baselineScopeCount} Deliverables
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="p-3 bg-hover border border-divider rounded-lg flex items-center justify-between">
                      <span className="text-xs font-semibold text-muted">Baseline Agreement Deliverables</span>
                      <span className="text-xs tabular-nums text-muted">{data?.baselineScopeCount} items</span>
                    </div>

                    {data?.scopeChanges && data.scopeChanges.length > 0 ? (
                      data.scopeChanges.map((change: any) => (
                        <div key={change.id} className="p-3 bg-hover border border-divider rounded-lg flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-2xs tabular-nums px-1.5 py-0.5 rounded bg-accent/10 text-accent font-semibold">
                              {change.code}
                            </span>
                            <span className="text-xs text-main">{change.title}</span>
                          </div>
                          <span className="text-xs tabular-nums font-semibold text-accent">{change.formattedScope}</span>
                        </div>
                      ))
                    ) : (
                      <div className="text-xs text-muted py-1 italic">
                        Scope matches original baseline. No approved additions or removals.
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-divider bg-card-bg flex items-center justify-between">
          <div className="flex items-center gap-2">
            {onOpenDNA && (
              <button
                onClick={onOpenDNA}
                className="px-3 py-1.5 rounded-lg bg-ink/[0.04] hover:bg-ink/[0.08] text-muted hover:text-main border border-divider text-xs font-semibold transition-colors flex items-center gap-1.5"
              >
                <Layers size={13} />
                <span>Explore Project DNA</span>
              </button>
            )}
            {onOpenProof && (
              <button
                onClick={onOpenProof}
                className="px-3 py-1.5 rounded-lg bg-ink/[0.04] hover:bg-ink/[0.08] text-muted hover:text-main border border-divider text-xs font-semibold transition-colors flex items-center gap-1.5"
              >
                <ShieldCheck size={13} className="text-success" />
                <span>Proof Mode</span>
              </button>
            )}
          </div>
          <button
            onClick={onClose}
            className="btn btn-primary btn-sm"
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
}
