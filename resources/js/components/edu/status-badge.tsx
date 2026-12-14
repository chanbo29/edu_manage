import { cn } from '@/lib/utils';

const tones: Record<string, string> = {
    active: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
    open: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
    enrolled: 'bg-sky-500/10 text-sky-700 dark:text-sky-400',
    present: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
    completed: 'bg-violet-500/10 text-violet-700 dark:text-violet-400',
    graduated: 'bg-violet-500/10 text-violet-700 dark:text-violet-400',
    late: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
    excused: 'bg-sky-500/10 text-sky-700 dark:text-sky-400',
    inactive: 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400',
    closed: 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400',
    dropped: 'bg-rose-500/10 text-rose-700 dark:text-rose-400',
    absent: 'bg-rose-500/10 text-rose-700 dark:text-rose-400',
    suspended: 'bg-rose-500/10 text-rose-700 dark:text-rose-400',
};

export function StatusBadge({ status }: { status: string }) {
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize',
                tones[status] ?? 'bg-muted text-muted-foreground',
            )}
        >
            {status}
        </span>
    );
}

export function GradeBadge({ letter }: { letter: string | null | undefined }) {
    if (!letter) {
        return <span className="text-muted-foreground">—</span>;
    }

    const tone = letter.startsWith('A')
        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
        : letter.startsWith('B')
          ? 'bg-sky-500/15 text-sky-700 dark:text-sky-400'
          : letter.startsWith('C')
            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
            : 'bg-rose-500/15 text-rose-700 dark:text-rose-400';

    return (
        <span
            className={cn(
                'inline-flex min-w-8 justify-center rounded-md px-1.5 py-0.5 text-xs font-semibold',
                tone,
            )}
        >
            {letter}
        </span>
    );
}
