import type { ReactNode } from 'react';

export function HeroBanner({
    eyebrow,
    title,
    description,
    children,
    aside,
}: {
    eyebrow?: string;
    title: string;
    description?: string;
    children?: ReactNode;
    aside?: ReactNode;
}) {
    return (
        <section className="bg-brand-gradient relative overflow-hidden rounded-3xl p-6 text-white shadow-xl shadow-primary/20 md:p-8">
            <div className="bg-grid-pattern absolute inset-0 opacity-50" />
            <div className="absolute -top-20 -right-16 size-72 rounded-full border border-white/10" />
            <div className="absolute -top-6 right-24 size-40 rounded-full border border-white/10" />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-xl">
                    {eyebrow && (
                        <p className="text-xs font-semibold tracking-wider text-brand-amber uppercase">
                            {eyebrow}
                        </p>
                    )}
                    <h1 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">
                        {title}
                    </h1>
                    {description && (
                        <p className="mt-2 text-sm text-white/70 md:text-base">
                            {description}
                        </p>
                    )}
                    {children && (
                        <div className="mt-5 flex flex-wrap gap-2">
                            {children}
                        </div>
                    )}
                </div>
                {aside && <div className="relative shrink-0">{aside}</div>}
            </div>
        </section>
    );
}

export function HeroButton({
    href,
    children,
    primary = false,
}: {
    href: string;
    children: ReactNode;
    primary?: boolean;
}) {
    return (
        <a
            href={href}
            className={
                primary
                    ? 'inline-flex h-10 items-center gap-2 rounded-xl bg-brand-amber px-4 text-sm font-semibold text-[oklch(0.22_0.06_275)] shadow-lg shadow-black/20 transition hover:brightness-105'
                    : 'inline-flex h-10 items-center gap-2 rounded-xl bg-white/10 px-4 text-sm font-semibold text-white ring-1 ring-white/20 backdrop-blur transition hover:bg-white/20'
            }
        >
            {children}
        </a>
    );
}
