import { UserRound } from 'lucide-react';
import { cn } from '@shared/lib/utils';

export function ProfileAvatar({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-full border border-primary/15 bg-accent text-primary shadow-[var(--surface-shadow)]',
        className
      )}
    >
      <UserRound className="size-[54%] fill-current/10" />
    </span>
  );
}
