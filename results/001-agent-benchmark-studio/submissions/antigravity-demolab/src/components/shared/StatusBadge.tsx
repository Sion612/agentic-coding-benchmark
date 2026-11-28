import { STATUS_META, type AcceptanceStatus } from '../../types/benchmark';

interface StatusBadgeProps {
  status: AcceptanceStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const meta = STATUS_META[status];
  return (
    <span
      className="inline-flex items-center rounded-md border px-2 py-0.5 text-[13px] font-medium leading-5 whitespace-nowrap"
      style={{
        color: meta.textColor,
        backgroundColor: meta.bgColor,
        borderColor: meta.borderColor,
      }}
    >
      {meta.label}
    </span>
  );
}
