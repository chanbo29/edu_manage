import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import type { Paginated } from '@/types/edu';

export function Pagination<T>({ meta }: { meta: Paginated<T> }) {
    if (meta.last_page <= 1) {
        return (
            <p className="px-1 text-sm text-muted-foreground">
                {meta.total} record{meta.total === 1 ? '' : 's'}
            </p>
        );
    }

    return (
        <div className="flex flex-col items-center justify-between gap-3 px-1 sm:flex-row">
            <p className="text-sm text-muted-foreground">
                Showing {meta.from}–{meta.to} of {meta.total}
            </p>
            <nav className="flex flex-wrap gap-1">
                {meta.links.map((link, i) => {
                    const label = link.label
                        .replace('&laquo;', '‹')
                        .replace('&raquo;', '›')
                        .replace(' Previous', '')
                        .replace('Next ', '');

                    return link.url ? (
                        <Link
                            key={i}
                            href={link.url}
                            preserveScroll
                            preserveState
                            className={cn(
                                'inline-flex h-8 min-w-8 items-center justify-center rounded-md border px-2 text-sm transition-colors hover:bg-accent',
                                link.active &&
                                    'border-primary bg-primary text-primary-foreground hover:bg-primary/90',
                            )}
                        >
                            {label}
                        </Link>
                    ) : (
                        <span
                            key={i}
                            className="inline-flex h-8 min-w-8 items-center justify-center rounded-md border px-2 text-sm text-muted-foreground opacity-50"
                        >
                            {label}
                        </span>
                    );
                })}
            </nav>
        </div>
    );
}
