import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const tones = {
    indigo: 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300',
    amber: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
    emerald: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300',
    rose: 'bg-rose-500/12 text-rose-600 dark:text-rose-300',
    sky: 'bg-sky-500/12 text-sky-600 dark:text-sky-300',
    violet: 'bg-violet-500/12 text-violet-600 dark:text-violet-300',
} as const;

export type StatTone = keyof typeof tones;

export function StatCard({
    label,
    value,
    hint,
    icon: Icon,
    tone = 'indigo',
}: {
    label: string;
    value: string | number;
    hint?: string;
    icon: LucideIcon;
    tone?: StatTone;
}) {
    return (
        <div className="card-shadow group relative overflow-hidden rounded-2xl border border-border/70 bg-card p-5 transition-transform hover:-translate-y-0.5">
            <div
                className={cn(
                    'absolute -top-8 -right-8 size-24 rounded-full opacity-40 blur-2xl',
                    tones[tone],
                )}
            />
            <div className="relative flex items-start justify-between">
                <span
                    className={cn(
                        'flex size-11 items-center justify-center rounded-xl',
                        tones[tone],
                    )}
                >
                    <Icon className="size-5" />
                </span>
            </div>
            <p className="relative mt-4 text-sm font-medium text-muted-foreground">
                {label}
            </p>
            <p className="relative mt-1 text-3xl font-bold tracking-tight tabular-nums">
                {value}
            </p>
            {hint && (
                <p className="relative mt-1 text-xs text-muted-foreground">
                    {hint}
                </p>
            )}
        </div>
    );
}
