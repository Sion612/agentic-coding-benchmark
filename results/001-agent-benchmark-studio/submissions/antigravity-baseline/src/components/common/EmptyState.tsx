import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="studio-card flex flex-col items-center justify-center rounded-xl px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E4E4DF] bg-[#F8F8F5] text-[#848C9A]">
        <Inbox className="h-5 w-5" />
      </div>
      <h3 className="mt-3.5 text-sm font-semibold text-[#141619]">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-[#525866]">
        {description}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
