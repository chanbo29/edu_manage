import { Head, Link, usePage } from '@inertiajs/react';
import {
    BookOpen,
    CalendarCheck,
    GraduationCap,
    History,
    School,
    Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const features = [
    {
        icon: Users,
        title: 'Students & Teachers',
        text: 'Complete profiles with login accounts for every student.',
    },
    {
        icon: BookOpen,
        title: 'Courses & Classes',
        text: 'Organise sections by term, room, schedule and capacity.',
    },
    {
        icon: GraduationCap,
        title: 'Gradebook & GPA',
        text: 'Weighted scores, automatic letter grades and GPA.',
    },
    {
        icon: CalendarCheck,
        title: 'Attendance',
        text: 'Take daily attendance in seconds with one-click status.',
    },
    {
        icon: School,
        title: 'Student Portal',
        text: 'Students see their classes, results and attendance.',
    },
    {
        icon: History,
        title: 'Activity Logs',
        text: 'A full audit trail of every change made by admins.',
    },
];

export default function Welcome() {
    const { auth } = usePage().props;

    return (
        <>
            <Head title="Welcome" />
            <div className="min-h-screen bg-background text-foreground">
                <div className="bg-brand-gradient relative overflow-hidden text-white">
                    <div className="bg-grid-pattern absolute inset-0 opacity-50" />
                    <header className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
                        <div className="flex items-center gap-3">
                            <span className="flex size-12 items-center justify-center rounded-xl bg-white p-1 shadow-lg shadow-black/20">
                                <img
                                    src="/images/wu-crest.webp"
                                    alt="Western University crest"
                                    className="size-full object-contain"
                                />
                            </span>
                            <span className="leading-tight">
                                <span className="block font-khmer text-xs text-white/75">
                                    សាកលវិទ្យាល័យវេស្ទើន
                                </span>
                                <span className="block font-extrabold tracking-wide uppercase">
                                    Western University
                                </span>
                            </span>
                        </div>
                        <nav className="flex gap-2">
                            {auth.user ? (
                                <Button asChild>
                                    <Link href="/dashboard">Dashboard</Link>
                                </Button>
                            ) : (
                                <>
                                    <Button
                                        className="bg-brand-amber text-[oklch(0.22_0.06_275)] hover:bg-brand-amber/90"
                                        asChild
                                    >
                                        <Link href="/login">Log in</Link>
                                    </Button>
                                </>
                            )}
                        </nav>
                    </header>

                    <section className="relative mx-auto flex max-w-6xl items-center gap-10 px-6 pt-16 pb-28">
                        <div className="max-w-2xl flex-1">
                            <p className="mb-3 text-sm font-semibold tracking-wider text-brand-amber uppercase">
                                Western University · Student Management System
                            </p>
                            <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
                                Where Quality Comes First —{' '}
                                <span className="text-brand-amber">
                                    in every class.
                                </span>
                            </h1>
                            <p className="mt-4 text-lg text-white/70">
                                The Western University portal helps
                                administrators manage students, teachers,
                                courses, classes, grades and attendance, and
                                gives every student a personal portal.
                            </p>
                            <div className="mt-8 flex gap-3">
                                <Button
                                    size="lg"
                                    className="bg-brand-amber text-[oklch(0.22_0.06_275)] hover:bg-brand-amber/90"
                                    asChild
                                >
                                    <Link
                                        href={
                                            auth.user ? '/dashboard' : '/login'
                                        }
                                    >
                                        {auth.user
                                            ? 'Go to dashboard'
                                            : 'Sign in'}
                                    </Link>
                                </Button>
                            </div>
                        </div>
                        <div className="hidden shrink-0 lg:block">
                            <div className="rotate-2 rounded-3xl bg-white p-6 shadow-2xl ring-1 shadow-black/30 ring-white/20">
                                <img
                                    src="/images/wu-logo.webp"
                                    alt="Western University — Where Quality Comes First!"
                                    className="w-[380px]"
                                />
                            </div>
                        </div>
                    </section>
                </div>

                <main className="mx-auto -mt-14 max-w-6xl px-6 pb-24">
                    <section className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {features.map((f) => (
                            <div
                                key={f.title}
                                className="card-shadow rounded-2xl border bg-card p-6 transition-transform hover:-translate-y-1"
                            >
                                <span className="mb-4 flex size-11 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                                    <f.icon className="size-5" />
                                </span>
                                <h3 className="font-semibold">{f.title}</h3>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {f.text}
                                </p>
                            </div>
                        ))}
                    </section>
                </main>

                <footer className="border-t py-6 text-center text-sm text-muted-foreground">
                    © {new Date().getFullYear()} Western University · Where
                    Quality Comes First!
                </footer>
            </div>
        </>
    );
}
