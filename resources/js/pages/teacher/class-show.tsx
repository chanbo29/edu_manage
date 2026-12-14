import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, CalendarCheck, GraduationCap, School } from 'lucide-react';
import { EmptyRow } from '@/components/edu/empty-state';
import { PageHeader } from '@/components/edu/page-header';
import { GradeBadge, StatusBadge } from '@/components/edu/status-badge';
import { Button } from '@/components/ui/button';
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

type Props = {
    schoolClass: {
        id: number;
        name: string;
        room: string | null;
        term: string;
        capacity: number;
        timetable: {
            id: number;
            day: string;
            time: string | null;
            course_id: number;
            course_code: string;
            course_name: string;
            teacher: string | null;
            mine: boolean;
        }[];
    };
    myCourses: { id: number; code: string; name: string }[];
    students: {
        id: number;
        student_code: string;
        name: string;
        email: string;
        phone: string | null;
        status: string;
        attendance: number | null;
        grades: Record<string, { total: number; letter: string | null }>;
    }[];
};

export default function TeacherClassShow({
    schoolClass,
    myCourses,
    students,
}: Props) {
    return (
        <>
            <Head title={schoolClass.name} />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    icon={School}
                    title={schoolClass.name}
                    description={`${schoolClass.term} · ${schoolClass.room ?? 'No room'} · ${students.length}/${schoolClass.capacity} students`}
                    actions={
                        <>
                            <Button variant="outline" asChild>
                                <Link href="/teacher/classes">
                                    <ArrowLeft className="size-4" /> Back
                                </Link>
                            </Button>
                            <Button variant="secondary" asChild>
                                <Link
                                    href={`/teacher/grades?class_id=${schoolClass.id}`}
                                >
                                    <GraduationCap className="size-4" /> Grades
                                </Link>
                            </Button>
                            <Button asChild>
                                <Link
                                    href={`/teacher/attendance?class_id=${schoolClass.id}`}
                                >
                                    <CalendarCheck className="size-4" /> Take
                                    attendance
                                </Link>
                            </Button>
                        </>
                    }
                />

                <Card>
                    <CardHeader>
                        <CardTitle>Class timetable</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                        {schoolClass.timetable.map((t) => (
                            <div
                                key={t.id}
                                className={cn(
                                    'rounded-xl border p-3 text-sm',
                                    t.mine
                                        ? 'border-primary/50 bg-primary/5'
                                        : 'opacity-60',
                                )}
                            >
                                <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    {t.day}
                                </p>
                                <p className="mt-1 font-mono text-xs font-semibold text-primary">
                                    {t.course_code}
                                </p>
                                <p className="leading-tight font-medium">
                                    {t.course_name}
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    {t.teacher ?? '—'}
                                    {t.time ? ` · ${t.time}` : ''}
                                </p>
                                {t.mine && (
                                    <p className="mt-1 text-[10px] font-semibold text-primary uppercase">
                                        Your course
                                    </p>
                                )}
                            </div>
                        ))}
                    </CardContent>
                </Card>

                <Card className="gap-0 py-0">
                    <CardHeader className="border-b py-4">
                        <CardTitle>Students</CardTitle>
                    </CardHeader>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Student</TableHead>
                                <TableHead>Phone</TableHead>
                                {myCourses.map((c) => (
                                    <TableHead
                                        key={c.id}
                                        className="text-center normal-case"
                                    >
                                        {c.code}
                                    </TableHead>
                                ))}
                                <TableHead>Attendance</TableHead>
                                <TableHead>Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {students.map((s) => (
                                <TableRow key={s.id}>
                                    <TableCell>
                                        <p className="font-medium">{s.name}</p>
                                        <p className="font-mono text-xs text-muted-foreground">
                                            {s.student_code}
                                        </p>
                                    </TableCell>
                                    <TableCell>{s.phone ?? '—'}</TableCell>
                                    {myCourses.map((c) => (
                                        <TableCell
                                            key={c.id}
                                            className="text-center"
                                        >
                                            <GradeBadge
                                                letter={s.grades[c.id]?.letter}
                                            />
                                        </TableCell>
                                    ))}
                                    <TableCell className="tabular-nums">
                                        {s.attendance === null
                                            ? '—'
                                            : `${s.attendance}%`}
                                    </TableCell>
                                    <TableCell>
                                        <StatusBadge status={s.status} />
                                    </TableCell>
                                </TableRow>
                            ))}
                            {students.length === 0 && (
                                <EmptyRow
                                    colSpan={myCourses.length + 4}
                                    text="No students enrolled yet."
                                />
                            )}
                        </TableBody>
                    </Table>
                </Card>
            </div>
        </>
    );
}

TeacherClassShow.layout = {
    breadcrumbs: [
        { title: 'My Classes', href: '/teacher/classes' },
        { title: 'Class', href: '#' },
    ],
};
