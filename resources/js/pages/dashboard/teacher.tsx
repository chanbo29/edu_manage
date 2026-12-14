import { Head, Link, usePage } from '@inertiajs/react';
import {
    BookOpen,
    CalendarCheck,
    CheckCircle2,
    Clock,
    GraduationCap,
    MapPin,
    TrendingUp,
    Users,
} from 'lucide-react';
import { HeroBanner, HeroButton } from '@/components/edu/hero-banner';
import { StatCard } from '@/components/edu/stat-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

type Slot = {
    id: number | string;
    class_id: number;
    class: string;
    room: string | null;
    day_of_week: number;
    day: string;
    time: string | null;
    course_id: number;
    course_code: string;
    course_name: string;
    teacher: string | null;
    students: number;
    attendance_taken_today: boolean;
};

type Props = {
    teacher: {
        name: string;
        teacher_code: string;
        specialization: string | null;
    } | null;
    courses: { id: number; code: string; name: string }[];
    stats: {
        classes: number;
        students: number;
        attendanceRate: number;
        averageScore: number;
    };
    today: Slot[];
    slots: Slot[];
    holidaysToday?: string[];
};

export default function TeacherDashboard({
    teacher,
    courses,
    stats,
    today,
    slots,
    holidaysToday = [],
}: Props) {
    const { auth } = usePage().props;
    const pending = today.filter((s) => !s.attendance_taken_today);
    const todayDow = ((new Date().getDay() + 6) % 7) + 1;

    return (
        <>
            <Head title="Teacher Dashboard" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <HeroBanner
                    eyebrow={`Teacher · ${teacher?.teacher_code ?? ''}${teacher?.specialization ? ' · ' + teacher.specialization : ''}`}
                    title={`Welcome, ${auth.user.name}`}
                    description={
                        slots.length === 0
                            ? 'No classes have been assigned to you yet. Please contact the administrator.'
                            : today.length === 0
                              ? 'You have no lessons today.'
                              : pending.length > 0
                                ? `Today you teach ${today.map((s) => `${s.course_code} (${s.class})`).join(', ')} — attendance not recorded yet.`
                                : 'Attendance is recorded for all of today’s lessons. Great job!'
                    }
                >
                    {courses.length > 0 && (
                        <div className="mb-1 flex w-full flex-wrap gap-1.5">
                            {courses.map((c) => (
                                <span
                                    key={c.id}
                                    className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-medium ring-1 ring-white/15"
                                >
                                    <span className="font-bold text-brand-amber">
                                        {c.code}
                                    </span>{' '}
                                    {c.name}
                                </span>
                            ))}
                        </div>
                    )}
                    <HeroButton
                        href={
                            today[0]
                                ? `/teacher/attendance?class_id=${today[0].class_id}&course_id=${today[0].course_id}`
                                : '/teacher/attendance'
                        }
                        primary
                    >
                        <CalendarCheck className="size-4" /> Take attendance
                    </HeroButton>
                    <HeroButton href="/teacher/grades">
                        <GraduationCap className="size-4" /> Enter grades
                    </HeroButton>
                </HeroBanner>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        label="My classes"
                        value={stats.classes}
                        icon={BookOpen}
                        tone="indigo"
                    />
                    <StatCard
                        label="My students"
                        value={stats.students}
                        icon={Users}
                        tone="violet"
                    />
                    <StatCard
                        label="Attendance rate"
                        value={`${stats.attendanceRate}%`}
                        icon={CalendarCheck}
                        tone="emerald"
                    />
                    <StatCard
                        label="Average score"
                        value={stats.averageScore}
                        hint="Out of 100"
                        icon={TrendingUp}
                        tone="amber"
                    />
                </div>

                {holidaysToday.length > 0 && (
                    <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
                        🎉 Holiday today: {holidaysToday.join(', ')}
                    </p>
                )}

                {today.length > 0 && (
                    <div className="grid gap-3 md:grid-cols-2">
                        {today.map((s) => (
                            <Link
                                key={s.id}
                                href={`/teacher/attendance?class_id=${s.class_id}&course_id=${s.course_id}`}
                                className="group card-shadow rounded-2xl border bg-card p-5 transition-colors hover:border-primary/40"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
                                            Today · {s.time ?? s.day}
                                        </p>
                                        <p className="mt-1 text-lg font-bold group-hover:text-primary">
                                            {s.course_code} — {s.course_name}
                                        </p>
                                        <p className="text-sm text-muted-foreground">
                                            {s.class} · {s.room ?? 'No room'} ·{' '}
                                            {s.students} students
                                        </p>
                                    </div>
                                    {s.attendance_taken_today ? (
                                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                            <CheckCircle2 className="size-3" />{' '}
                                            Taken
                                        </span>
                                    ) : (
                                        <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                                            Pending
                                        </span>
                                    )}
                                </div>
                            </Link>
                        ))}
                    </div>
                )}

                <Card className="gap-0 py-0">
                    <CardHeader className="flex flex-row items-center justify-between border-b py-4">
                        <CardTitle>My weekly teaching schedule</CardTitle>
                        <Link
                            href="/teacher/classes"
                            className="text-sm text-primary hover:underline"
                        >
                            My classes →
                        </Link>
                    </CardHeader>
                    <CardContent className="px-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Day</TableHead>
                                    <TableHead>Time</TableHead>
                                    <TableHead>Course</TableHead>
                                    <TableHead>Class</TableHead>
                                    <TableHead>Teacher</TableHead>
                                    <TableHead>Students</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {slots.map((s) => (
                                    <TableRow
                                        key={s.id}
                                        className={cn(
                                            s.day_of_week === todayDow &&
                                                'bg-primary/5',
                                        )}
                                    >
                                        <TableCell className="font-semibold">
                                            {s.day}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            <span className="flex items-center gap-1.5">
                                                <Clock className="size-3.5" />{' '}
                                                {s.time ?? '—'}
                                            </span>
                                        </TableCell>
                                        <TableCell>
                                            <span className="font-mono text-xs font-semibold text-primary">
                                                {s.course_code}
                                            </span>{' '}
                                            {s.course_name}
                                        </TableCell>
                                        <TableCell>
                                            <Link
                                                href={`/teacher/classes/${s.class_id}`}
                                                className="font-medium hover:underline"
                                            >
                                                {s.class}
                                            </Link>
                                            <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                                <MapPin className="size-3" />{' '}
                                                {s.room ?? '—'}
                                            </p>
                                        </TableCell>
                                        <TableCell>
                                            {s.teacher ?? '—'}
                                        </TableCell>
                                        <TableCell className="tabular-nums">
                                            {s.students}
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {slots.length === 0 && (
                                    <TableRow>
                                        <TableCell
                                            colSpan={6}
                                            className="py-10 text-center text-muted-foreground"
                                        >
                                            No teaching schedule yet.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

TeacherDashboard.layout = {
    breadcrumbs: [{ title: 'Dashboard', href: '/dashboard' }],
};
