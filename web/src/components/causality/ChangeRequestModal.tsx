import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, GitBranch, AlertCircle } from 'lucide-react';
import { causalityApi } from '../../lib/causalityApi';

interface ChangeRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  onCreated: () => void;
}

export default function ChangeRequestModal({
  isOpen,
  onClose,
  projectId,
  onCreated,
}: ChangeRequestModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [costImpact, setCostImpact] = useState<number>(5000);
  const [scheduleImpactDays, setScheduleImpactDays] = useState<number>(3);
  const [scopeImpactCount, setScopeImpactCount] = useState<number>(1);
  const [requesterType] = useState<'client' | 'owner' | 'lead'>('client');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setSubmitting(true);
    setError(null);

    try {
      await causalityApi.createChangeRequest({
        projectId,
        title: title.trim(),
        description: description.trim(),
        costImpact: Number(costImpact),
        scheduleImpactDays: Number(scheduleImpactDays),
        scopeImpactCount: Number(scopeImpactCount),
        requesterType,
      });

      onCreated();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to submit Change Request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-scrim/80 backdrop-blur-md animate-fade-in select-none">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="w-full max-w-xl bg-card-bg border border-divider rounded-xl shadow-2xl overflow-hidden flex flex-col text-main"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-divider bg-card-bg flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/30 flex items-center justify-center text-accent">
              <GitBranch size={18} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-main tracking-tight">
                Submit Formal Change Request
              </h2>
              <p className="text-xs text-muted">Proposes scope, cost, and schedule adjustments with branching preview</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-ink/[0.06] text-muted hover:text-main">
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-danger/10 border border-danger/20 text-danger text-xs flex items-center gap-2">
              <AlertCircle size={14} />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="changerequestmodal-change-request-title" className="text-xs font-semibold text-muted block mb-1">Change request title</label>
            <input id="changerequestmodal-change-request-title"
              type="text"
              required
              placeholder="e.g. Add Google Authentication Flow"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-hover border border-divider text-xs text-main placeholder-muted focus:outline-none focus:border-accent"
            />
          </div>

          <div>
            <label htmlFor="changerequestmodal-business-rationale-description" className="text-xs font-semibold text-muted block mb-1">Business Rationale & Description</label>
            <textarea id="changerequestmodal-business-rationale-description"
              rows={3}
              placeholder="Explain why this change is requested..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-hover border border-divider text-xs text-main placeholder-muted focus:outline-none focus:border-accent"
            />
          </div>

          {/* Impact Matrix Inputs */}
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div>
              <label htmlFor="changerequestmodal-cost-impact" className="text-2xs tabular-nums text-muted block mb-1">Cost Impact (₹)</label>
              <input id="changerequestmodal-cost-impact"
                type="number"
                value={costImpact}
                onChange={(e) => setCostImpact(Number(e.target.value))}
                className="w-full px-3 py-1.5 rounded bg-hover border border-divider text-xs tabular-nums text-main focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label htmlFor="changerequestmodal-schedule-days" className="text-2xs tabular-nums text-muted block mb-1">Schedule (+Days)</label>
              <input id="changerequestmodal-schedule-days"
                type="number"
                value={scheduleImpactDays}
                onChange={(e) => setScheduleImpactDays(Number(e.target.value))}
                className="w-full px-3 py-1.5 rounded bg-hover border border-divider text-xs tabular-nums text-main focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label htmlFor="changerequestmodal-scope-items" className="text-2xs tabular-nums text-muted block mb-1">Scope (+Items)</label>
              <input id="changerequestmodal-scope-items"
                type="number"
                value={scopeImpactCount}
                onChange={(e) => setScopeImpactCount(Number(e.target.value))}
                className="w-full px-3 py-1.5 rounded bg-hover border border-divider text-xs tabular-nums text-main focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          {/* Project Branch Preview */}
          <div className="p-3.5 bg-hover border border-divider rounded-lg mt-2 space-y-2">
            <span className="text-2xs text-muted block flex items-center gap-1">
              <GitBranch size={12} className="text-accent" />
              Impact on the project
            </span>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 rounded bg-ink/[0.02] border border-divider">
                <span className="text-2xs tabular-nums text-muted block">Keep current path</span>
                <span className="text-muted font-semibold mt-1 block">Maintains Existing Schedule & Cost</span>
              </div>
              <div className="p-2.5 rounded bg-accent/10 border border-accent/20">
                <span className="text-2xs tabular-nums text-accent block">Accept change path</span>
                <span className="text-main font-semibold mt-1 block">
                  +{scheduleImpactDays}d • {costImpact >= 0 ? '+' : ''}₹{costImpact}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-divider flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg bg-ink/[0.04] hover:bg-ink/[0.08] text-muted hover:text-main text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary btn-sm"
            >
              {submitting ? 'Submitting...' : 'Submit change request'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
