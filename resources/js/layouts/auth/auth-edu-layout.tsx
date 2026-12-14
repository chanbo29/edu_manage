import { Link } from '@inertiajs/react';
import { CalendarCheck, MapPin, Sparkles, TrendingUp } from 'lucide-react';
import type { AuthLayoutProps } from '@/types';

export default function AuthEduLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
            {/* Brand panel */}
            <aside className="bg-brand-gradient relative hidden overflow-hidden p-10 text-white lg:flex lg:flex-col">
                <div className="bg-grid-pattern absolute inset-0 opacity-60" />
                <div className="absolute -right-24 -bottom-24 size-96 rounded-full border border-white/10" />
                <div className="absolute -right-10 -bottom-10 size-64 rounded-full border border-white/10" />

                <Link
                    href="/"
                    className="relative z-10 flex items-center gap-4"
                >
                    <span className="flex size-[72px] items-center justify-center rounded-2xl bg-white p-1.5 shadow-xl shadow-black/25">
                        <img
                            src="/images/wu-crest.webp"
                            alt="Western University crest"
                            className="size-full object-contain"
                        />
                    </span>
                    <span>
                        <span className="block font-khmer text-sm text-white/80">
                            សាកលវិទ្យាល័យវេស្ទើន
                        </span>
                        <span className="block text-xl leading-tight font-extrabold tracking-wide uppercase">
                            Western University
                        </span>
                        <span className="block text-xs font-medium text-brand-amber italic">
                            Where Quality Comes First!
                        </span>
                    </span>
                </Link>

                <div className="relative z-10 mt-auto max-w-lg">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/90 ring-1 ring-white/15 backdrop-blur">
                        <Sparkles className="size-3.5 text-brand-amber" />
                        Student Management System · 2026–2027
                    </span>
                    <h2 className="mt-5 text-4xl leading-[1.1] font-bold tracking-tight xl:text-5xl">
                        Every student, class and grade —{' '}
                        <span className="text-brand-amber">in one place.</span>
                    </h2>
                    <p className="mt-4 text-base text-white/70">
                        Track enrollments, record attendance in seconds and
                        publish results Western University students can see
                        instantly.
                    </p>

                    <div className="mt-10 grid grid-cols-2 gap-4">
                        <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur-md">
                            <div className="flex items-center gap-2 text-xs text-white/70">
                                <TrendingUp className="size-4 text-brand-amber" />
                                Average GPA
                            </div>
                            <p className="mt-2 text-3xl font-bold">3.42</p>
                            <div className="mt-3 flex h-10 items-end gap-1">
                                {[40, 55, 48, 70, 62, 80, 74, 90].map(
                                    (h, i) => (
                                        <span
                                            key={i}
                                            className="flex-1 rounded-t-[3px] bg-white/30 last:bg-brand-amber"
                                            style={{ height: `${h}%` }}
                                        />
                                    ),
                                )}
                            </div>
                        </div>
                        <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur-md">
                            <div className="flex items-center gap-2 text-xs text-white/70">
                                <CalendarCheck className="size-4 text-brand-amber" />
                                Attendance today
                            </div>
                            <p className="mt-2 text-3xl font-bold">94%</p>
                            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/15">
                                <div className="h-full w-[94%] rounded-full bg-brand-amber" />
                            </div>
                            <p className="mt-2 text-xs text-white/60">
                                212 of 226 present
                            </p>
                        </div>
                    </div>
                </div>

                <p className="relative z-10 mt-10 flex items-center gap-2 text-xs text-white/50">
                    <MapPin className="size-4" />
                    Official student portal of Western University · Cambodia
                </p>
            </aside>

            {/* Form panel */}
            <main className="flex items-center justify-center px-6 py-12 sm:px-10">
                <div className="w-full max-w-[400px]">
                    <Link href="/" className="mb-10 block lg:hidden">
                        <img
                            src="/images/wu-logo.webp"
                            alt="Western University — Where Quality Comes First!"
                            className="h-16 w-auto dark:rounded-xl dark:bg-white dark:p-2"
                        />
                    </Link>
                    <div className="mb-8 space-y-2">
                        <h1 className="text-3xl font-bold tracking-tight">
                            {title}
                        </h1>
                        {description && (
                            <p className="text-sm text-muted-foreground">
                                {description}
                            </p>
                        )}
                    </div>
                    {children}
                </div>
            </main>
        </div>
    );
}
