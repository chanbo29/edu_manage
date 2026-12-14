import { Head, router } from '@inertiajs/react';
import {
    CheckCircle2,
    GraduationCap,
    Save,
    TrendingUp,
    Users,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { EmptyRow } from '@/components/edu/empty-state';
import { PageHeader } from '@/components/edu/page-header';
import { GradeBadge } from '@/components/edu/status-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
import type { Option } from '@/types/edu';

type Row = {
    enrollment_id: number;
    student_code: string;
    name: string;
    attendance_score: number;
    assignment_score: number;
    midterm_score: number;
    final_score: number;
    total_score: number | null;
    letter_grade: string | null;
    remarks: string;
};

type Props = {
    classes: Option[];
    classId: number | null;
    courses: Option[];
    courseId: number | null;
    base: string;
    rows: Row[];
};

type ScoreKey =
    | 'attendance_score'
    | 'assignment_score'
    | 'midterm_score'
    | 'final_score';

const components: { key: ScoreKey; label: string; max: number }[] = [
    { key: 'attendance_score', label: 'Attendance', max: 10 },
    { key: 'assignment_score', label: 'Assignment', max: 20 },
    { key: 'midterm_score', label: 'Midterm', max: 30 },
    { key: 'final_score', label: 'Final', max: 40 },
];

function letterFor(total: number): string {
    if (total >= 85) return 'A';
    if (total >= 80) return 'B+';
    if (total >= 70) return 'B';
    if (total >= 65) return 'C+';
    if (total >= 50) return 'C';
    if (total >= 45) return 'D';

    return 'F';
}

function totalOf(r: Row): number {
    return (
        r.attendance_score + r.assignment_score + r.midterm_score + r.final_score
    );
}

export default function GradesIndex({
    classes,
    classId,
    courses,
    courseId,
    rows,
    base,
}: Props) {
    const [data, setData] = useState<Row[]>(rows);
    const [loadedFor, setLoadedFor] = useState(rows);
    const [processing, setProcessing] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [savedAt, setSavedAt] = useState<number | null>(null);

    // Reset local state when the server sends new rows (e.g. class changed / after save).
    if (loadedFor !== rows) {
        setLoadedFor(rows);
        setData(rows);
    }

    // Skip the autosave effect that would otherwise fire right after rows
    // load from the server (class/course switch, or right after a save).
    const skipNextAutoSaveRef = useRef(true);
    useEffect(() => {
        skipNextAutoSaveRef.current = true;
    }, [rows]);

    const update = (
        index: number,
        key: ScoreKey | 'remarks',
        value: string,
    ) => {
        setData((prev) =>
            prev.map((r, i) =>
                i === index
                    ? {
                          ...r,
                          [key]:
                              key === 'remarks'
                                  ? value
                                  : value === ''
                                    ? 0
                                    : Number(value),
                      }
                    : r,
            ),
        );
    };

    const save = () => {
        if (!classId || !courseId) return;
        router.put(
            `${base}/classes/${classId}/grades`,
            {
                course_id: courseId,
                grades: data.map((r) => ({
                    enrollment_id: r.enrollment_id,
                    attendance_score: r.attendance_score,
                    assignment_score: r.assignment_score,
                    midterm_score: r.midterm_score,
                    final_score: r.final_score,
                    remarks: r.remarks,
                })),
            },
            {
                preserveScroll: true,
                preserveState: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
                onError: (e) => setErrors(e),
                onSuccess: () => {
                    setErrors({});
                    setSavedAt(Date.now());
                },
            },
        );
    };

    // Autosave: debounce edits, then save automatically. The manual "Save
    // grades" button still works for an immediate save.
    useEffect(() => {
        if (skipNextAutoSaveRef.current) {
            skipNextAutoSaveRef.current = false;

            return;
        }

        if (!classId || !courseId) return;

        const timeout = setTimeout(() => save(), 900);

        return () => clearTimeout(timeout);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data]);

    const totals = data.map(totalOf);
    const average = totals.length
        ? Math.round((totals.reduce((a, b) => a + b, 0) / totals.length) * 10) /
          10
        : 0;
    const passRate = totals.length
        ? Math.round((totals.filter((t) => t >= 50).length / totals.length) * 100)
        : 0;

    return (
        <>
            <Head title="Grades" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    icon={GraduationCap}
                    title="Gradebook"
                    description="Attendance /10 · Assignment /20 · Midterm /30 · Final /40 = Total /100"
                    actions={
                        <div className="flex items-center gap-3">
                            <span className="text-xs text-muted-foreground">
                                {processing
                                    ? 'Saving…'
                                    : savedAt
                                      ? 'All changes saved'
                                      : null}
                            </span>
                            <Button
                                onClick={save}
                                disabled={
                                    processing ||
                                    data.length === 0 ||
                                    !courseId
                                }
                            >
                                <Save className="size-4" /> Save grades
                            </Button>
                        </div>
                    }
                />

                <Card className="gap-0 py-0">
                    <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center">
                        <NativeSelect
                            className="sm:max-w-xs"
                            value={classId ?? ''}
                            onChange={(e) =>
                                router.get(
                                    `${base}/grades`,
                                    { class_id: e.target.value },
                                    { preserveScroll: true },
                                )
                            }
                        >
                            {classes.length === 0 && (
                                <option value="">No classes</option>
                            )}
                            {classes.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.label}
                                </option>
                            ))}
                        </NativeSelect>
                        <NativeSelect
                            className="sm:max-w-xs"
                            value={courseId ?? ''}
                            onChange={(e) =>
                                router.get(
                                    `${base}/grades`,
                                    {
                                        class_id: classId,
                                        course_id: e.target.value,
                                    },
                                    { preserveScroll: true },
                                )
                            }
                        >
                            {courses.length === 0 && (
                                <option value="">
                                    No courses in timetable
                                </option>
                            )}
                            {courses.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.label}
                                </option>
                            ))}
                        </NativeSelect>

                        <div className="flex items-center gap-4 text-sm text-muted-foreground sm:ml-auto">
                            <span className="inline-flex items-center gap-1.5">
                                <Users className="size-4" />
                                {data.length} students
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <TrendingUp className="size-4" />
                                Avg {average}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <CheckCircle2 className="size-4" />
                                {passRate}% passing
                            </span>
                        </div>
                    </div>

                    {Object.keys(errors).length > 0 && (
                        <p className="border-b bg-destructive/10 px-4 py-2 text-sm text-destructive">
                            Some scores are out of range. Check the highlighted
                            cells.
                        </p>
                    )}

                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="sticky left-0 bg-card">
                                        Student
                                    </TableHead>
                                    {components.map((c) => (
                                        <TableHead
                                            key={c.key}
                                            className="text-center"
                                        >
                                            {c.label}{' '}
                                            <span className="normal-case text-muted-foreground">
                                                /{c.max}
                                            </span>
                                        </TableHead>
                                    ))}
                                    <TableHead className="text-center">
                                        Total
                                    </TableHead>
                                    <TableHead className="text-center">
                                        Grade
                                    </TableHead>
                                    <TableHead>Remarks</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {data.map((r, i) => {
                                    const total = totalOf(r);

                                    return (
                                        <TableRow key={r.enrollment_id}>
                                            <TableCell className="sticky left-0 bg-card">
                                                <p className="font-medium">
                                                    {r.name}
                                                </p>
                                                <p className="font-mono text-xs text-muted-foreground">
                                                    {r.student_code}
                                                </p>
                                            </TableCell>
                                            {components.map((c) => (
                                                <TableCell
                                                    key={c.key}
                                                    className="text-center"
                                                >
                                                    <Input
                                                        type="number"
                                                        min={0}
                                                        max={c.max}
                                                        step="0.5"
                                                        className="mx-auto h-10 w-20 text-center text-base font-semibold tabular-nums"
                                                        value={r[c.key]}
                                                        aria-invalid={
                                                            !!errors[
                                                                `grades.${i}.${c.key}`
                                                            ] ||
                                                            r[c.key] > c.max
                                                        }
                                                        onFocus={(e) =>
                                                            e.target.select()
                                                        }
                                                        onChange={(e) =>
                                                            update(
                                                                i,
                                                                c.key,
                                                                e.target.value,
                                                            )
                                                        }
                                                    />
                                                </TableCell>
                                            ))}
                                            <TableCell className="text-center font-semibold tabular-nums">
                                                {Math.round(total * 100) / 100}
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <GradeBadge
                                                    letter={letterFor(total)}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <Input
                                                    className="h-9 min-w-40"
                                                    value={r.remarks}
                                                    onChange={(e) =>
                                                        update(
                                                            i,
                                                            'remarks',
                                                            e.target.value,
                                                        )
                                                    }
                                                />
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                                {data.length === 0 && (
                                    <EmptyRow
                                        colSpan={8}
                                        text="No students enrolled in this class."
                                    />
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </Card>
            </div>
        </>
    );
}

GradesIndex.layout = {
    breadcrumbs: [{ title: 'Grades', href: '/admin/grades' }],
};
