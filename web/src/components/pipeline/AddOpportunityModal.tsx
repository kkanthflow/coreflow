import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  OPPORTUNITY_STAGES,
  type CreateOpportunityInput,
  type OpportunityStage,
} from '../../types/dashboard';

interface AddOpportunityModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  initialStage?: OpportunityStage;
  onClose: () => void;
  onSubmit: (input: CreateOpportunityInput) => Promise<void>;
}

export function AddOpportunityModal({
  isOpen,
  isSubmitting,
  initialStage = 'Lead',
  onClose,
  onSubmit,
}: AddOpportunityModalProps) {
  const [name, setName] = useState('');
  const [client, setClient] = useState('');
  const [amount, setAmount] = useState('');
  const [stage, setStage] = useState<OpportunityStage>(initialStage);
  const [owner, setOwner] = useState('');

  useEffect(() => {
    if (isOpen) {
      setStage(initialStage);
    }
  }, [isOpen, initialStage]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!name.trim() || !client.trim()) return;

    const numericAmount = Number(amount);
    try {
      await onSubmit({
        name: name.trim(),
        client: client.trim(),
        amount: Number.isFinite(numericAmount) && numericAmount >= 0 ? numericAmount : 0,
        stage,
        owner: owner.trim() || undefined,
      });

      setName('');
      setClient('');
      setAmount('');
      setStage('Lead');
      setOwner('');
      onClose();
    } catch {
      // Error feedback is displayed via toast in caller; keep form inputs intact
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/65 backdrop-blur-xs animate-fade-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-opportunity-title"
        className="bg-elevated border border-line dark:border-line rounded-xl max-w-md w-full p-5 space-y-4 shadow-2xl text-main"
      >
        <div className="flex justify-between items-center border-b border-line dark:border-line pb-3">
          <h3 id="add-opportunity-title" className="text-sm font-semibold">
            Add Opportunity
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
          <div>
            <label
              htmlFor="opp-name"
              className="block text-xs font-semibold text-main mb-1"
            >
              Opportunity Name *
            </label>
            <input
              id="opp-name"
              type="text"
              required
              placeholder="e.g. Enterprise Cloud Licensing"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 bg-surface-2 dark:bg-surface border border-line dark:border-line rounded-lg text-xs text-main focus:outline-none focus:ring-1 focus:ring-info"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="opp-client"
                className="block text-xs font-semibold text-main mb-1"
              >
                Client / Account *
              </label>
              <input
                id="opp-client"
                type="text"
                required
                placeholder="e.g. Acme Corp Pvt Ltd"
                value={client}
                onChange={(e) => setClient(e.target.value)}
                className="w-full px-3 py-2 bg-surface-2 dark:bg-surface border border-line dark:border-line rounded-lg text-xs text-main focus:outline-none focus:ring-1 focus:ring-info"
              />
            </div>

            <div>
              <label
                htmlFor="opp-amount"
                className="block text-xs font-semibold text-main mb-1"
              >
                Deal Value (₹) *
              </label>
              <input
                id="opp-amount"
                type="number"
                min="0"
                step="any"
                required
                placeholder="500000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 bg-surface-2 dark:bg-surface border border-line dark:border-line rounded-lg text-xs tabular-nums text-main focus:outline-none focus:ring-1 focus:ring-info"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="opp-stage"
                className="block text-xs font-semibold text-main mb-1"
              >
                Pipeline Stage
              </label>
              <select
                id="opp-stage"
                value={stage}
                onChange={(e) => setStage(e.target.value as OpportunityStage)}
                className="w-full px-3 py-2 bg-surface-2 dark:bg-surface border border-line dark:border-line rounded-lg text-xs text-main focus:outline-none focus:ring-1 focus:ring-info"
              >
                {OPPORTUNITY_STAGES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="opp-owner"
                className="block text-xs font-semibold text-main mb-1"
              >
                Account Owner
              </label>
              <input
                id="opp-owner"
                type="text"
                placeholder="e.g. Account Owner"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                className="w-full px-3 py-2 bg-surface-2 dark:bg-surface border border-line dark:border-line rounded-lg text-xs text-main focus:outline-none focus:ring-1 focus:ring-info"
              />
            </div>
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
              {isSubmitting ? 'Saving...' : 'Save Opportunity'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
