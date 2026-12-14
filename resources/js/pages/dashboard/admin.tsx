import { Head, Link, usePage } from '@inertiajs/react';
import {
    BookOpen,
    CalendarCheck,
    Plus,
    GraduationCap,
    School,
    TrendingUp,
    UserRound,
    Users,
} from 'lucide-react';
import { HeroBanner, HeroButton } from '@/components/edu/hero-banner';
import { StatCard } from '@/components/edu/stat-card';
import { StatusBadge } from '@/components/edu/status-badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

type Props = {
    stats: {
        students: number;
        activeStudents: number;
        teachers: number;
        courses: number;
        classes: number;
        enrollments: number;
        attendanceRate: number;
        averageScore: number;
    };
    gradeDistribution: { grade: string; total: number }[];
    classesBySize: {
        id: number;
        label: string;
        enrolled: number;
        capacity: number;
    }[];
    recentActivity: {
        id: number;
        action: string;
        description: string;
        created_at: string;
        user: { id: number; name: string } | null;
    }[];
    recentStudents: {
        id: number;
        student_code: string;
        status: string;
        user: { name: string; email: string };
    }[];
};

const gradeColors: Record<string, string> = {
    A: 'bg-emerald-500',
    'B+': 'bg-sky-500',
    B: 'bg-sky-400',
    'C+': 'bg-amber-400',
    C: 'bg-amber-500',
    D: 'bg-orange-500',
    F: 'bg-rose-500',
};

export default function AdminDashboard({
    stats,
    gradeDistribution,
    classesBySize,
    recentActivity,
    recentStudents,
}: Props) {
    const maxGrade = Math.max(1, ...gradeDistribution.map((g) => g.total));
    const { auth } = usePage().props;
    const hour = new Date().getHours();
    const greeting =
        hour < 12
            ? 'Good morning'
            : hour < 18
              ? 'Good afternoon'
              : 'Good evening';

    return (
        <>
            <Head title="Admin Dashboard" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <HeroBanner
                    eyebrow="Western University · Admin dashboard"
                    title={`${greeting}, ${auth.user.name.split(' ')[0]}`}
                    description={`${stats.activeStudents} active students across ${stats.classes} classes this semester. Here's what's happening today.`}
                    aside={
                        <div className="grid grid-cols-2 gap-3">
                            <div className="rounded-2xl bg-white/10 px-5 py-4 ring-1 ring-white/15 backdrop-blur">
                                <p className="text-xs text-white/60">
                                    Avg. score
                                </p>
                                <p className="text-2xl font-bold">
                                    {stats.averageScore}
                                </p>
                            </div>
                            <div className="rounded-2xl bg-white/10 px-5 py-4 ring-1 ring-white/15 backdrop-blur">
                                <p className="text-xs text-white/60">
                                    Attendance
                                </p>
                                <p className="text-2xl font-bold">
                                    {stats.attendanceRate}%
                                </p>
                            </div>
                        </div>
                    }
                >
                    <HeroButton href="/admin/students" primary>
                        <Plus className="size-4" /> Add student
                    </HeroButton>
                    <HeroButton href="/admin/attendance">
                        <CalendarCheck className="size-4" /> Take attendance
                    </HeroButton>
                </HeroBanner>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        label="Students"
                        value={stats.students}
                        hint={`${stats.activeStudents} active`}
                        icon={Users}
                        tone="indigo"
                    />
                    <StatCard
                        label="Teachers"
                        value={stats.teachers}
                        icon={UserRound}
                        tone="amber"
                    />
                    <StatCard
                        label="Courses / Classes"
                        value={`${stats.courses} / ${stats.classes}`}
                        hint={`${stats.enrollments} enrollments`}
                        icon={BookOpen}
                        tone="violet"
                    />
                    <StatCard
                        label="Attendance rate"
                        value={`${stats.attendanceRate}%`}
                        hint={`Average score ${stats.averageScore}/100`}
                        icon={CalendarCheck}
                        tone="emerald"
                    />
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <GraduationCap className="size-4" /> Grade
                                distribution
                            </CardTitle>
                            <CardDescription>
                                Letter grades across all enrollments
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="flex h-64 items-end gap-3">
                                {gradeDistribution.map((g) => (
                                    <div
                                        key={g.grade}
                                        className="flex flex-1 flex-col items-center gap-1.5"
                                    >
                                        <span className="text-xs font-medium tabular-nums">
                                            {g.total}
                                        </span>
                                        <div
                                            className={`w-full rounded-t-md ${gradeColors[g.grade]}`}
                                            style={{
                                                height: `${(g.total / maxGrade) * 190 + 4}px`,
                                            }}
                                        />
                                        <span className="text-xs text-muted-foreground">
                                            {g.grade}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <School className="size-4" /> Class capacity
                            </CardTitle>
                            <CardDescription>
                                Largest classes by enrollment
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3.5">
                            {classesBySize.map((c) => {
                                const pct = Math.min(
                                    100,
                                    Math.round((c.enrolled / c.capacity) * 100),
                                );

                                return (
                                    <Link
                                        key={c.id}
                                        href={`/admin/classes/${c.id}`}
                                        className="block space-y-1.5"
                                    >
                                        <div className="flex justify-between text-sm">
                                            <span className="font-medium">
                                                {c.label}
                                            </span>
                                            <span className="text-muted-foreground tabular-nums">
                                                {c.enrolled}/{c.capacity}
                                            </span>
                                        </div>
                                        <div className="h-2 overflow-hidden rounded-full bg-muted">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-primary to-[oklch(0.6_0.2_300)]"
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </Link>
                                );
                            })}
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-4 lg:grid-cols-5">
                    <Card className="lg:col-span-3">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <TrendingUp className="size-4" /> Recent
                                activity
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ul className="space-y-3">
                                {recentActivity.map((a) => (
                                    <li
                                        key={a.id}
                                        className="flex items-start gap-3 text-sm"
                                    >
                                        <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-lg bg-secondary text-[10px] font-bold text-secondary-foreground uppercase">
                                            {a.action.slice(0, 2)}
                                        </span>
                                        <div className="flex-1">
                                            <p>{a.description}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {a.user?.name ?? 'System'} ·{' '}
                                                {new Date(
                                                    a.created_at,
                                                ).toLocaleString()}
                                            </p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                            <Link
                                href="/admin/activity-logs"
                                className="mt-4 inline-block text-sm text-primary hover:underline"
                            >
                                View all activity →
                            </Link>
                        </CardContent>
                    </Card>

                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle>Newest students</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ul className="divide-y">
                                {recentStudents.map((s) => (
                                    <li key={s.id}>
                                        <Link
                                            href={`/admin/students/${s.id}`}
                                            className="flex items-center justify-between py-2.5 text-sm"
                                        >
                                            <div>
                                                <p className="font-medium">
                                                    {s.user.name}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {s.student_code}
                                                </p>
                                            </div>
                                            <StatusBadge status={s.status} />
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}

AdminDashboard.layout = {
    breadcrumbs: [{ title: 'Dashboard', href: '/dashboard' }],
};
