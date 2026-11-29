import { useEffect, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmModal({
  isOpen,
  title = 'Are you sure?',
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  isDestructive = true,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); previous?.focus?.(); };
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-scrim/55 flex items-end sm:items-center justify-center p-4 animate-fade-in" onMouseDown={onCancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        className="w-full max-w-md bg-elevated border border-line rounded-xl shadow-lg animate-scale-in"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="p-5 flex gap-4">
          <span
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
 isDestructive ? 'bg-danger/10 text-danger' : 'bg-accent/10 text-accent'
            }`}
            aria-hidden
          >
            <AlertTriangle size={17} />
          </span>
          <div className="min-w-0">
            <h3 id="confirm-title" className="text-base font-semibold text-main">{title}</h3>
            <p id="confirm-message" className="text-sm text-muted mt-1 leading-relaxed">{message}</p>
          </div>
        </div>
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 px-5 py-3.5 border-t border-line bg-surface-2/50 rounded-b-xl">
          <button ref={cancelRef} type="button" onClick={onCancel} className="btn btn-secondary">
            {cancelText}
          </button>
          <button type="button" onClick={onConfirm} className={`btn ${isDestructive ? 'btn-danger' : 'btn-primary'}`}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
