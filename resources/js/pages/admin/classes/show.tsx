import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    CalendarCheck,
    CalendarDays,
    GraduationCap,
    School,
    UserMinus,
    UserPlus,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { ConfirmDelete } from '@/components/edu/confirm-delete';
import { EmptyRow } from '@/components/edu/empty-state';
import { PageHeader } from '@/components/edu/page-header';
import { GradeBadge, StatusBadge } from '@/components/edu/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { Option, SchoolClass } from '@/types/edu';

type EnrollmentRow = {
    id: number;
    status: string;
    student: { id: number; student_code: string; name: string; email: string };
    attendance: number | null;
    average: number | null;
    grades: Record<string, string | null>;
};

type Props = {
    schoolClass: SchoolClass;
    enrollments: EnrollmentRow[];
    availableStudents: Option[];
    inOtherClasses: number;
};

export default function ClassShow({
    schoolClass,
    enrollments,
    availableStudents,
    inOtherClasses,
}: Props) {
    const [open, setOpen] = useState(false);
    const [selected, setSelected] = useState<number[]>([]);
    const [filter, setFilter] = useState('');
    const [processing, setProcessing] = useState(false);
    const today = ((new Date().getDay() + 6) % 7) + 1; // 1 = Monday

    const courses = useMemo(() => {
        const seen = new Set<number>();

        return schoolClass.schedules.filter((s) =>
            seen.has(s.course_id) ? false : (seen.add(s.course_id), true),
        );
    }, [schoolClass.schedules]);

    const filtered = useMemo(
        () =>
            availableStudents.filter((s) =>
                s.label.toLowerCase().includes(filter.toLowerCase()),
            ),
        [availableStudents, filter],
    );

    const seatsLeft = schoolClass.capacity - enrollments.length;

    const enroll = () => {
        router.post(
            `/admin/classes/${schoolClass.id}/enrollments`,
            { student_ids: selected },
            {
                preserveScroll: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
                onSuccess: () => {
                    setSelected([]);
                    setOpen(false);
                },
            },
        );
    };

    const toggle = (id: number) =>
        setSelected((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
        );

    return (
        <>
            <Head title={`Class ${schoolClass.name}`} />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    icon={School}
                    title={schoolClass.name}
                    description={`${schoolClass.semester} ${schoolClass.academic_year} · ${schoolClass.room ?? 'No room'} · ${enrollments.length}/${schoolClass.capacity} students`}
                    actions={
                        <>
                            <Button variant="outline" asChild>
                                <Link href="/admin/classes">
                                    <ArrowLeft className="size-4" /> Back
                                </Link>
                            </Button>
                            <Button variant="secondary" asChild>
                                <Link
                                    href={`/admin/grades?class_id=${schoolClass.id}`}
                                >
                                    <GraduationCap className="size-4" /> Grades
                                </Link>
                            </Button>
                            <Button variant="secondary" asChild>
                                <Link
                                    href={`/admin/attendance?class_id=${schoolClass.id}`}
                                >
                                    <CalendarCheck className="size-4" />{' '}
                                    Attendance
                                </Link>
                            </Button>
                            <Button
                                onClick={() => setOpen(true)}
                                disabled={seatsLeft <= 0}
                            >
                                <UserPlus className="size-4" /> Enroll students
                            </Button>
                        </>
                    }
                />

                {/* Timetable */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <CalendarDays className="size-4" /> Weekly timetable
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                        {schoolClass.schedules.map((s) => (
                            <div
                                key={s.id}
                                className={cn(
                                    'rounded-xl border p-4',
                                    s.day_of_week === today
                                        ? 'border-primary/50 bg-primary/5 ring-2 ring-primary/15'
                                        : 'bg-gradient-to-br from-card to-secondary/40',
                                )}
                            >
                                <p className="flex items-center justify-between text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    {s.day}
                                    {s.day_of_week === today && (
                                        <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground normal-case">
                                            Today
                                        </span>
                                    )}
                                </p>
                                <p className="mt-2 font-mono text-xs font-semibold text-primary">
                                    {s.course_code}
                                </p>
                                <p className="leading-tight font-semibold">
                                    {s.course_name}
                                </p>
                                <p className="mt-2 text-sm text-muted-foreground">
                                    {s.teacher ?? 'No teacher'}
                                </p>
                                {s.start_time && (
                                    <p className="text-xs text-muted-foreground">
                                        {s.start_time}–{s.end_time}
                                    </p>
                                )}
                            </div>
                        ))}
                    </CardContent>
                </Card>

                {/* Roster */}
                <Card className="gap-0 py-0">
                    <CardHeader className="border-b py-4">
                        <CardTitle>Students</CardTitle>
                    </CardHeader>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Student</TableHead>
                                {courses.map((c) => (
                                    <TableHead
                                        key={c.course_id}
                                        className="text-center normal-case"
                                    >
                                        {c.course_code}
                                    </TableHead>
                                ))}
                                <TableHead>Average</TableHead>
                                <TableHead>Attendance</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">
                                    Remove
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {enrollments.map((e) => (
                                <TableRow key={e.id}>
                                    <TableCell>
                                        <Link
                                            href={`/admin/students/${e.student.id}`}
                                            className="font-medium hover:underline"
                                        >
                                            {e.student.name}
                                        </Link>
                                        <p className="font-mono text-xs text-muted-foreground">
                                            {e.student.student_code}
                                        </p>
                                    </TableCell>
                                    {courses.map((c) => (
                                        <TableCell
                                            key={c.course_id}
                                            className="text-center"
                                        >
                                            <GradeBadge
                                                letter={e.grades[c.course_id]}
                                            />
                                        </TableCell>
                                    ))}
                                    <TableCell className="tabular-nums">
                                        {e.average ?? '—'}
                                    </TableCell>
                                    <TableCell className="tabular-nums">
                                        {e.attendance === null
                                            ? '—'
                                            : `${e.attendance}%`}
                                    </TableCell>
                                    <TableCell>
                                        <NativeSelect
                                            className="h-8 w-32"
                                            value={e.status}
                                            onChange={(ev) =>
                                                router.patch(
                                                    `/admin/enrollments/${e.id}`,
                                                    { status: ev.target.value },
                                                    { preserveScroll: true },
                                                )
                                            }
                                        >
                                            <option value="enrolled">
                                                Enrolled
                                            </option>
                                            <option value="dropped">
                                                Dropped
                                            </option>
                                            <option value="completed">
                                                Completed
                                            </option>
                                        </NativeSelect>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <ConfirmDelete
                                            url={`/admin/enrollments/${e.id}`}
                                            title={`Remove ${e.student.name}?`}
                                            description="Their grades and attendance for this class will also be removed."
                                            trigger={
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8 text-muted-foreground hover:text-destructive"
                                                    aria-label="Remove"
                                                >
                                                    <UserMinus className="size-4" />
                                                </Button>
                                            }
                                        />
                                    </TableCell>
                                </TableRow>
                            ))}
                            {enrollments.length === 0 && (
                                <EmptyRow
                                    colSpan={courses.length + 5}
                                    text="No students enrolled yet."
                                />
                            )}
                        </TableBody>
                    </Table>
                </Card>
            </div>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Enroll students</DialogTitle>
                        <DialogDescription>
                            {seatsLeft} seat{seatsLeft === 1 ? '' : 's'} left.
                            Students study every course in this class’s
                            timetable.
                            {inOtherClasses > 0 && (
                                <span className="mt-1 block text-xs">
                                    {inOtherClasses} student
                                    {inOtherClasses === 1
                                        ? ' is'
                                        : 's are'}{' '}
                                    hidden because they are already enrolled in
                                    another class this semester.
                                </span>
                            )}
                        </DialogDescription>
                    </DialogHeader>
                    <Input
                        placeholder="Filter students…"
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                    />
                    <div className="max-h-72 space-y-1 overflow-y-auto rounded-md border p-2">
                        {filtered.map((s) => (
                            <label
                                key={s.id}
                                className="flex cursor-pointer items-center gap-3 rounded px-2 py-1.5 text-sm hover:bg-accent"
                            >
                                <Checkbox
                                    checked={selected.includes(s.id)}
                                    onCheckedChange={() => toggle(s.id)}
                                />
                                {s.label}
                            </label>
                        ))}
                        {filtered.length === 0 && (
                            <p className="p-4 text-center text-sm text-muted-foreground">
                                All active students are already in a class this
                                semester.
                            </p>
                        )}
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={enroll}
                            disabled={selected.length === 0 || processing}
                        >
                            Enroll {selected.length || ''}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

ClassShow.layout = {
    breadcrumbs: [
        { title: 'Classes', href: '/admin/classes' },
        { title: 'Class', href: '#' },
    ],
};
