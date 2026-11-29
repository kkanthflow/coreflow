import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  RELEASE_STAGES,
  type CreateReleaseInput,
  type ReleaseEnvironment,
  type ReleaseStage,
  type ReleaseStatus,
} from '../../types/dashboard';

interface AddReleaseModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (input: CreateReleaseInput) => Promise<void>;
}

const RELEASE_STATUS_OPTIONS: readonly ReleaseStatus[] = [
  'In progress',
  'Success',
  'Failed',
] as const;

export function AddReleaseModal({
  isOpen,
  isSubmitting,
  onClose,
  onSubmit,
}: AddReleaseModalProps) {
  const [versionTag, setVersionTag] = useState('');
  const [currentStage, setCurrentStage] = useState<ReleaseStage>('Build');
  const [status, setStatus] = useState<ReleaseStatus>('In progress');
  const [owner, setOwner] = useState('');
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!versionTag.trim()) return;

    const environment: ReleaseEnvironment = currentStage;
    await onSubmit({
      versionTag: versionTag.trim(),
      environment,
      currentStage,
      status,
      owner: owner.trim() || 'Release Engineering',
      notes: notes.trim() || undefined,
    });

    setVersionTag('');
    setCurrentStage('Build');
    setStatus('In progress');
    setOwner('');
    setNotes('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/65 backdrop-blur-xs animate-fade-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-release-title"
        className="bg-elevated border border-line dark:border-line rounded-xl max-w-md w-full p-5 space-y-4 shadow-2xl text-main"
      >
        <div className="flex justify-between items-center border-b border-line dark:border-line pb-3">
          <h3 id="add-release-title" className="text-sm font-semibold">
            Create Release Tag
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-muted hover:text-main cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="rel-tag"
                className="block text-xs font-semibold text-main mb-1"
              >
                Version Tag *
              </label>
              <input
                id="rel-tag"
                type="text"
                required
                placeholder="e.g. v2.6.1-rc.1"
                value={versionTag}
                onChange={(e) => setVersionTag(e.target.value)}
                className="w-full px-3 py-2 bg-surface-2 dark:bg-surface border border-line dark:border-line rounded-lg text-xs tabular-nums text-main focus:outline-none focus:ring-1 focus:ring-info"
              />
            </div>

            <div>
              <label
                htmlFor="rel-owner"
                className="block text-xs font-semibold text-main mb-1"
              >
                Release Owner *
              </label>
              <input
                id="rel-owner"
                type="text"
                required
                placeholder="e.g. Karthik Subramanian"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                className="w-full px-3 py-2 bg-surface-2 dark:bg-surface border border-line dark:border-line rounded-lg text-xs text-main focus:outline-none focus:ring-1 focus:ring-info"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="rel-stage"
                className="block text-xs font-semibold text-main mb-1"
              >
                Current Stage / Env
              </label>
              <select
                id="rel-stage"
                value={currentStage}
                onChange={(e) => setCurrentStage(e.target.value as ReleaseStage)}
                className="w-full px-3 py-2 bg-surface-2 dark:bg-surface border border-line dark:border-line rounded-lg text-xs text-main focus:outline-none focus:ring-1 focus:ring-info"
              >
                {RELEASE_STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="rel-status"
                className="block text-xs font-semibold text-main mb-1"
              >
                Status
              </label>
              <select
                id="rel-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ReleaseStatus)}
                className="w-full px-3 py-2 bg-surface-2 dark:bg-surface border border-line dark:border-line rounded-lg text-xs text-main focus:outline-none focus:ring-1 focus:ring-info"
              >
                {RELEASE_STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="rel-notes"
              className="block text-xs font-semibold text-main mb-1"
            >
              Release Notes
            </label>
            <textarea
              id="rel-notes"
              rows={2}
              placeholder="Summary of changelog or deployment gate..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 bg-surface-2 dark:bg-surface border border-line dark:border-line rounded-lg text-xs text-main focus:outline-none focus:ring-1 focus:ring-info resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-line dark:border-line">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs text-muted hover:text-main cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn btn-primary btn-sm"
            >
              {isSubmitting ? 'Creating...' : 'Create Release'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

