import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export function PageHeader({
    title,
    description,
    actions,
    icon: Icon,
}: {
    title: string;
    description?: string;
    actions?: ReactNode;
    icon?: LucideIcon;
}) {
    return (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
                {Icon && (
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground ring-1 ring-primary/10">
                        <Icon className="size-6" />
                    </span>
                )}
                <div className="space-y-0.5">
                    <h1 className="text-2xl font-bold tracking-tight md:text-[1.7rem]">
                        {title}
                    </h1>
                    {description && (
                        <p className="text-sm text-muted-foreground">
                            {description}
                        </p>
                    )}
                </div>
            </div>
            {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
    );
}
