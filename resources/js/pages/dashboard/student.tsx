import { Head, Link, usePage } from '@inertiajs/react';
import {
    Award,
    BookOpen,
    CalendarCheck,
    Clock,
    GraduationCap,
    Layers,
    MapPin,
    UserRound,
} from 'lucide-react';
import { HeroBanner, HeroButton } from '@/components/edu/hero-banner';
import { StatCard } from '@/components/edu/stat-card';
import { GradeBadge } from '@/components/edu/status-badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

type Lesson = {
    id: number;
    day_of_week: number;
    day: string;
    class: string;
    room: string | null;
    course: string;
    teacher: string | null;
    time: string | null;
    total: number | null;
    letter: string | null;
};

type Props = {
    student: {
        student_code: string;
        status: string;
        enrollment_date: string | null;
        classes: string[];
    } | null;
    stats?: {
        courses: number;
        credits: number;
        gpa: number;
        attendanceRate: number;
    };
    today?: Lesson[];
    timetable?: Lesson[];
};

export default function StudentDashboard({
    student,
    stats,
    today,
    timetable,
}: Props) {
    const { auth } = usePage().props;

    if (!student || !stats || !timetable || !today) {
        return (
            <div className="p-6">
                <Head title="Dashboard" />
                <p className="text-muted-foreground">
                    Your student profile has not been set up yet. Please contact
                    the administrator.
                </p>
            </div>
        );
    }

    const todayDow = ((new Date().getDay() + 6) % 7) + 1;

    return (
        <>
            <Head title="My Dashboard" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <HeroBanner
                    eyebrow={`Student ID · ${student.student_code}${student.classes.length ? ' · ' + student.classes.join(', ') : ''}`}
                    title={`Hello, ${auth.user.name.split(' ').slice(-1)[0]} 👋`}
                    description={
                        today.length > 0
                            ? `Today: ${today.map((l) => l.course).join(', ')}${today[0].time ? ' at ' + today[0].time : ''}.`
                            : student.classes.length
                              ? 'No lessons today. Enjoy your day!'
                              : 'You are not in a class yet. Please contact the administrator.'
                    }
                    aside={
                        <div className="relative flex size-36 items-center justify-center">
                            <svg
                                viewBox="0 0 120 120"
                                className="absolute inset-0 -rotate-90"
                            >
                                <circle
                                    cx="60"
                                    cy="60"
                                    r="52"
                                    fill="none"
                                    stroke="white"
                                    strokeOpacity="0.15"
                                    strokeWidth="10"
                                />
                                <circle
                                    cx="60"
                                    cy="60"
                                    r="52"
                                    fill="none"
                                    stroke="var(--brand-amber)"
                                    strokeWidth="10"
                                    strokeLinecap="round"
                                    strokeDasharray={`${(stats.gpa / 4) * 326.7} 326.7`}
                                />
                            </svg>
                            <div className="text-center">
                                <p className="text-3xl font-bold">
                                    {stats.gpa.toFixed(2)}
                                </p>
                                <p className="text-xs text-white/60">
                                    GPA / 4.00
                                </p>
                            </div>
                        </div>
                    }
                >
                    <HeroButton href="/my/grades" primary>
                        <GraduationCap className="size-4" /> View my grades
                    </HeroButton>
                    <HeroButton href="/my/classes">
                        <BookOpen className="size-4" /> My timetable
                    </HeroButton>
                </HeroBanner>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        label="Courses"
                        value={stats.courses}
                        icon={BookOpen}
                        tone="indigo"
                    />
                    <StatCard
                        label="Total credits"
                        value={stats.credits}
                        icon={Layers}
                        tone="violet"
                    />
                    <StatCard
                        label="GPA"
                        value={stats.gpa.toFixed(2)}
                        hint="Out of 4.00"
                        icon={Award}
                        tone="amber"
                    />
                    <StatCard
                        label="Attendance"
                        value={`${stats.attendanceRate}%`}
                        icon={CalendarCheck}
                        tone="emerald"
                    />
                </div>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>My week</CardTitle>
                        <Link
                            href="/my/classes"
                            className="text-sm text-primary hover:underline"
                        >
                            Full timetable →
                        </Link>
                    </CardHeader>
                    <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                        {timetable.map((l) => (
                            <div
                                key={l.id}
                                className={cn(
                                    'flex flex-col rounded-xl border p-4',
                                    l.day_of_week === todayDow
                                        ? 'border-primary/50 bg-primary/5 ring-2 ring-primary/15'
                                        : 'bg-gradient-to-br from-card to-secondary/40',
                                )}
                            >
                                <div className="flex items-center justify-between">
                                    <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                        {l.day}
                                    </p>
                                    <GradeBadge letter={l.letter} />
                                </div>
                                <p className="mt-2 leading-tight font-semibold">
                                    {l.course}
                                </p>
                                <div className="mt-auto space-y-0.5 pt-3 text-xs text-muted-foreground">
                                    <p className="flex items-center gap-1.5">
                                        <UserRound className="size-3.5" />{' '}
                                        {l.teacher ?? 'TBA'}
                                    </p>
                                    {l.time && (
                                        <p className="flex items-center gap-1.5">
                                            <Clock className="size-3.5" />{' '}
                                            {l.time}
                                        </p>
                                    )}
                                    <p className="flex items-center gap-1.5">
                                        <MapPin className="size-3.5" />{' '}
                                        {l.room ?? '—'} · {l.class}
                                    </p>
                                </div>
                            </div>
                        ))}
                        {timetable.length === 0 && (
                            <p className="text-sm text-muted-foreground">
                                No timetable yet.
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

StudentDashboard.layout = {
    breadcrumbs: [{ title: 'Dashboard', href: '/dashboard' }],
};
