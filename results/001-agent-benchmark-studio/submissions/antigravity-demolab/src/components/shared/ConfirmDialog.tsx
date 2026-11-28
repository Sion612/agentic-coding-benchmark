import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  tone?: 'danger' | 'neutral';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  tone = 'danger',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onCancel]);

  if (!open) return null;

  const confirmStyle =
    tone === 'danger'
      ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B]'
      : 'bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-hover)]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="surface-card w-full max-w-md p-6 shadow-lg">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <AlertTriangle
              className={`h-5 w-5 shrink-0 ${
                tone === 'danger' ? 'text-[#B91C1C]' : 'text-[var(--accent-primary)]'
              }`}
              aria-hidden="true"
            />
            <h2
              id="confirm-dialog-title"
              className="text-[18px] font-semibold text-[var(--text-primary)]"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="focus-ring ui-transition rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            aria-label="关闭确认弹窗"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-3 text-[14px] leading-6 text-[var(--text-secondary)]">
          {description}
        </p>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="focus-ring ui-transition rounded-lg border border-[var(--border-subtle)] bg-white px-4 py-2 text-[14px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            取消
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`focus-ring ui-transition rounded-lg px-4 py-2 text-[14px] font-medium ${confirmStyle}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
