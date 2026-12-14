import { usePage } from '@inertiajs/react';
import { CalendarDays, Moon, Sun } from 'lucide-react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { Button } from '@/components/ui/button';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useAppearance } from '@/hooks/use-appearance';
import { useInitials } from '@/hooks/use-initials';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const { auth } = usePage().props;
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const getInitials = useInitials();
    const today = new Date().toLocaleDateString(undefined, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });

    return (
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 rounded-t-xl border-b border-border/60 bg-background/80 px-4 backdrop-blur-md md:px-6">
            <SidebarTrigger className="-ml-1 size-9 rounded-lg" />
            <span className="h-5 w-px bg-border" />
            <Breadcrumbs breadcrumbs={breadcrumbs} />

            <div className="ml-auto flex items-center gap-2">
                <span className="hidden items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-xs text-muted-foreground lg:flex">
                    <CalendarDays className="size-3.5" />
                    {today}
                </span>
                <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full"
                    aria-label="Toggle theme"
                    onClick={() =>
                        updateAppearance(
                            resolvedAppearance === 'dark' ? 'light' : 'dark',
                        )
                    }
                >
                    {resolvedAppearance === 'dark' ? (
                        <Sun className="size-4" />
                    ) : (
                        <Moon className="size-4" />
                    )}
                </Button>
                <div className="flex items-center gap-2.5 rounded-full border bg-card py-1 pr-3 pl-1">
                    <span className="flex size-7 items-center justify-center rounded-full bg-gradient-to-br from-primary to-[oklch(0.6_0.2_300)] text-[11px] font-bold text-white">
                        {getInitials(auth.user.name)}
                    </span>
                    <span className="hidden text-left leading-tight sm:block">
                        <span className="block text-xs font-semibold">
                            {auth.user.name}
                        </span>
                        <span className="block text-[10px] font-medium tracking-wide text-primary uppercase">
                            {auth.user.role}
                        </span>
                    </span>
                </div>
            </div>
        </header>
    );
}
