import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = '确认',
  cancelLabel = '取消',
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141619]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="studio-card w-full max-w-md rounded-xl p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                destructive
                  ? 'border-[#F6C8C3] bg-[#FEF0EE] text-[#B42318]'
                  : 'border-[#F4DBA6] bg-[#FEF6E7] text-[#9A5B13]'
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <h3
                id="confirm-dialog-title"
                className="text-base font-semibold text-[#141619]"
              >
                {title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#525866]">
                {description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="studio-focus rounded-md p-1 text-[#848C9A] hover:bg-[#F0F0EB] hover:text-[#141619]"
            aria-label="关闭对话框"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="studio-focus rounded-lg border border-[#E4E4DF] bg-white px-3.5 py-2 text-sm font-medium text-[#3D434E] transition hover:bg-[#F8F8F5]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`studio-focus rounded-lg px-3.5 py-2 text-sm font-medium text-white transition ${
              destructive
                ? 'bg-[#B42318] hover:bg-[#961D13]'
                : 'bg-[#141619] hover:bg-[#262A31]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
