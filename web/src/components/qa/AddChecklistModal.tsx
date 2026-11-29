import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { CreateChecklistInput } from '../../types/dashboard';

interface AddChecklistModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (input: CreateChecklistInput) => Promise<void>;
}

export function AddChecklistModal({
  isOpen,
  isSubmitting,
  onClose,
  onSubmit,
}: AddChecklistModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [itemsText, setItemsText] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsedItems = itemsText
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    if (!title.trim() || parsedItems.length === 0) return;

    await onSubmit({
      title: title.trim(),
      description: description.trim() || undefined,
      items: parsedItems,
    });

    setTitle('');
    setDescription('');
    setItemsText('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/65 backdrop-blur-xs animate-fade-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-checklist-title"
        className="bg-elevated border border-line dark:border-line rounded-xl max-w-md w-full p-5 space-y-4 shadow-2xl text-main"
      >
        <div className="flex justify-between items-center border-b border-line dark:border-line pb-3">
          <h3 id="add-checklist-title" className="text-sm font-semibold">
            Add QA Checklist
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
              htmlFor="chk-title"
              className="block text-xs font-semibold text-main mb-1"
            >
              Checklist Title *
            </label>
            <input
              id="chk-title"
              type="text"
              required
              placeholder="e.g. Payment Security Release Gate"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 bg-surface-2 dark:bg-surface border border-line dark:border-line rounded-lg text-xs text-main focus:outline-none focus:ring-1 focus:ring-info"
            />
          </div>

          <div>
            <label
              htmlFor="chk-desc"
              className="block text-xs font-semibold text-main mb-1"
            >
              Description
            </label>
            <input
              id="chk-desc"
              type="text"
              placeholder="Scope or verification target (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 bg-surface-2 dark:bg-surface border border-line dark:border-line rounded-lg text-xs text-main focus:outline-none focus:ring-1 focus:ring-info"
            />
          </div>

          <div>
            <label
              htmlFor="chk-items"
              className="block text-xs font-semibold text-main mb-1"
            >
              Verification Steps (one per line) *
            </label>
            <textarea
              id="chk-items"
              rows={4}
              required
              placeholder={'Verify zero console errors\nTest webhook signature validation\nConfirm responsive mobile layout'}
              value={itemsText}
              onChange={(e) => setItemsText(e.target.value)}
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
              {isSubmitting ? 'Saving...' : 'Save Checklist'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

