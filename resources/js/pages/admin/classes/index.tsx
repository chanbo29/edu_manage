import { Head, Link, router, useForm } from '@inertiajs/react';
import { CalendarDays, Eye, Pencil, Plus, School, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ConfirmDelete } from '@/components/edu/confirm-delete';
import { EmptyRow } from '@/components/edu/empty-state';
import { Field } from '@/components/edu/field';
import { PageHeader } from '@/components/edu/page-header';
import { Pagination } from '@/components/edu/pagination';
import { SearchInput } from '@/components/edu/search-input';
import { StatusBadge } from '@/components/edu/status-badge';
import { TimetableStrip } from '@/components/edu/timetable-strip';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
import { SearchSelect } from '@/components/ui/search-select';
import type { SearchSelectOption } from '@/components/ui/search-select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { DAYS } from '@/types/edu';
import type { Paginated, SchoolClass } from '@/types/edu';

type CourseOpt = {
    id: number;
    code: string;
    name: string;
    teacher_ids: number[];
};

type Props = {
    classes: Paginated<SchoolClass>;
    filters: { search: string; course_id: number | null };
    courses: CourseOpt[];
    teachers: { id: number; name: string }[];
};

type Row = {
    day_of_week: string;
    course_id: string;
    teacher_id: string;
    start_time: string;
    end_time: string;
    sessions: string;
};

type FormData = {
    name: string;
    room: string;
    semester: string;
    academic_year: string;
    capacity: string;
    status: string;
    start_date: string;
    weeks: string;
    faculty: string;
    major: string;
    batch: string;
    year_level: string;
    shift: string;
    schedules: Row[];
};

const emptyRow = (day: number): Row => ({
    day_of_week: String(day),
    course_id: '',
    teacher_id: '',
    start_time: '08:00',
    end_time: '11:00',
    sessions: '2',
});

const emptyForm: FormData = {
    name: '',
    room: '',
    semester: 'Semester 1',
    academic_year: '2026-2027',
    capacity: '40',
    status: 'open',
    start_date: '',
    weeks: '15',
    faculty: 'Faculty of Science and Technology',
    major: '',
    batch: '',
    year_level: '',
    shift: '',
    schedules: [1, 2, 3, 4, 5].map(emptyRow),
};

export default function ClassesIndex({
    classes,
    filters,
    courses,
    teachers,
}: Props) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<SchoolClass | null>(null);
    const form = useForm<FormData>({ ...emptyForm });
    const errors = form.errors as Record<string, string | undefined>;

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData({
            ...emptyForm,
            schedules: [1, 2, 3, 4, 5].map(emptyRow),
        });
        setOpen(true);
    };

    const openEdit = (c: SchoolClass) => {
        setEditing(c);
        form.clearErrors();
        form.setData({
            name: c.name,
            room: c.room ?? '',
            semester: c.semester,
            academic_year: c.academic_year,
            capacity: String(c.capacity),
            status: c.status,
            start_date: c.start_date ?? '',
            weeks: String(c.weeks ?? 15),
            faculty: c.faculty ?? '',
            major: c.major ?? '',
            batch: c.batch ?? '',
            year_level: c.year_level ?? '',
            shift: c.shift ?? '',
            schedules: c.schedules.map((s) => ({
                day_of_week: String(s.day_of_week),
                course_id: String(s.course_id),
                teacher_id: s.teacher_id ? String(s.teacher_id) : '',
                start_time: s.start_time ?? '',
                end_time: s.end_time ?? '',
                sessions: String(s.sessions ?? 2),
            })),
        });
        setOpen(true);
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => setOpen(false),
        };

        if (editing) {
            form.put(`/admin/classes/${editing.id}`, options);
        } else {
            form.post('/admin/classes', options);
        }
    };

    const setRow = (i: number, patch: Partial<Row>) =>
        form.setData(
            'schedules',
            form.data.schedules.map((r, idx) =>
                idx === i ? { ...r, ...patch } : r,
            ),
        );

    const usedDays = form.data.schedules.map((r) => Number(r.day_of_week));
    const addRow = () => {
        const free = DAYS.find((d) => !usedDays.includes(d.value));
        if (free)
            form.setData('schedules', [
                ...form.data.schedules,
                emptyRow(free.value),
            ]);
    };

    const removeRow = (i: number) =>
        form.setData(
            'schedules',
            form.data.schedules.filter((_, idx) => idx !== i),
        );

    /** Teachers who manage the selected course come first. */
    const teacherOptions = (courseId: string) => {
        const course = courses.find((c) => String(c.id) === courseId);
        const assigned = teachers.filter((t) =>
            course?.teacher_ids.includes(t.id),
        );
        const others = teachers.filter(
            (t) => !course?.teacher_ids.includes(t.id),
        );

        return { assigned, others };
    };

    const courseSearchOptions: SearchSelectOption[] = courses.map((c) => ({
        value: String(c.id),
        label: `${c.code} — ${c.name}`,
    }));

    const teacherSearchOptions = (courseId: string): SearchSelectOption[] => {
        const { assigned, others } = teacherOptions(courseId);

        return [
            ...assigned.map((t) => ({
                value: String(t.id),
                label: t.name,
                group: 'Manages this course',
            })),
            ...others.map((t) => ({
                value: String(t.id),
                label: t.name,
                group: assigned.length ? 'Other teachers' : undefined,
            })),
        ];
    };

    const field = (key: Exclude<keyof FormData, 'schedules'>) => ({
        id: key,
        value: form.data[key],
        onChange: (
            e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
        ) => form.setData(key, e.target.value),
        'aria-invalid': !!errors[key],
    });

    return (
        <>
            <Head title="Classes" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    icon={School}
                    title="Classes"
                    description="Student groups with a weekly timetable — one course and teacher per day."
                    actions={
                        <Button onClick={openCreate}>
                            <Plus className="size-4" /> Add class
                        </Button>
                    }
                />

                <Card className="gap-0 py-0">
                    <div className="flex flex-col gap-3 border-b p-4 sm:flex-row">
                        <SearchInput
                            url="/admin/classes"
                            value={filters.search}
                            params={{
                                course_id: filters.course_id ?? undefined,
                            }}
                            placeholder="Search class, room, course, teacher…"
                        />
                        <NativeSelect
                            className="sm:w-64"
                            value={filters.course_id ?? ''}
                            onChange={(e) =>
                                router.get(
                                    '/admin/classes',
                                    {
                                        search: filters.search || undefined,
                                        course_id: e.target.value || undefined,
                                    },
                                    { preserveState: true, replace: true },
                                )
                            }
                        >
                            <option value="">All courses</option>
                            {courses.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.code} — {c.name}
                                </option>
                            ))}
                        </NativeSelect>
                    </div>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Class</TableHead>
                                <TableHead>Weekly timetable</TableHead>
                                <TableHead>Term</TableHead>
                                <TableHead>Students</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {classes.data.map((c) => (
                                <TableRow key={c.id}>
                                    <TableCell>
                                        <Link
                                            href={`/admin/classes/${c.id}`}
                                            className="font-semibold hover:underline"
                                        >
                                            {c.name}
                                        </Link>
                                        <p className="text-xs text-muted-foreground">
                                            {c.room ?? 'No room'}
                                        </p>
                                    </TableCell>
                                    <TableCell>
                                        <TimetableStrip slots={c.schedules} />
                                    </TableCell>
                                    <TableCell className="text-xs">
                                        {c.semester}
                                        <br />
                                        <span className="text-muted-foreground">
                                            {c.academic_year}
                                        </span>
                                    </TableCell>
                                    <TableCell className="tabular-nums">
                                        {c.enrollments_count}/{c.capacity}
                                    </TableCell>
                                    <TableCell>
                                        <StatusBadge status={c.status} />
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-8"
                                            asChild
                                        >
                                            <Link
                                                href={`/admin/classes/${c.id}`}
                                                aria-label="View"
                                            >
                                                <Eye className="size-4" />
                                            </Link>
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-8"
                                            onClick={() => openEdit(c)}
                                            aria-label="Edit"
                                        >
                                            <Pencil className="size-4" />
                                        </Button>
                                        <ConfirmDelete
                                            url={`/admin/classes/${c.id}`}
                                            title={`Delete class ${c.name}?`}
                                            description="Its timetable, enrollments, grades and attendance will be deleted."
                                        />
                                    </TableCell>
                                </TableRow>
                            ))}
                            {classes.data.length === 0 && (
                                <EmptyRow
                                    colSpan={6}
                                    text="No classes yet. Click “Add class” to create one."
                                />
                            )}
                        </TableBody>
                    </Table>
                    <div className="border-t p-4">
                        <Pagination meta={classes} />
                    </div>
                </Card>
            </div>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
                    <DialogHeader>
                        <DialogTitle>
                            {editing ? 'Edit class' : 'Add class'}
                        </DialogTitle>
                        <DialogDescription>
                            A class is a group of students. Set one course and
                            teacher for each day of the week.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submit} className="grid gap-6">
                        <div className="grid gap-4 sm:grid-cols-3">
                            <Field
                                label="Class name"
                                htmlFor="name"
                                error={errors.name}
                                className="sm:col-span-2"
                            >
                                <Input
                                    {...field('name')}
                                    placeholder="e.g. CS Year 4 – A"
                                    required
                                />
                            </Field>
                            <Field
                                label="Room"
                                htmlFor="room"
                                error={errors.room}
                            >
                                <Input
                                    {...field('room')}
                                    placeholder="e.g. Room 204"
                                />
                            </Field>
                            <Field
                                label="Semester"
                                htmlFor="semester"
                                error={errors.semester}
                            >
                                <NativeSelect {...field('semester')}>
                                    <option>Semester 1</option>
                                    <option>Semester 2</option>
                                    <option>Summer</option>
                                </NativeSelect>
                            </Field>
                            <Field
                                label="Academic year"
                                htmlFor="academic_year"
                                error={errors.academic_year}
                            >
                                <Input
                                    {...field('academic_year')}
                                    placeholder="2026-2027"
                                    required
                                />
                            </Field>
                            <div className="grid grid-cols-2 gap-4">
                                <Field
                                    label="Capacity"
                                    htmlFor="capacity"
                                    error={errors.capacity}
                                >
                                    <Input
                                        type="number"
                                        min={1}
                                        {...field('capacity')}
                                        required
                                    />
                                </Field>
                                <Field
                                    label="Status"
                                    htmlFor="status"
                                    error={errors.status}
                                >
                                    <NativeSelect {...field('status')}>
                                        <option value="open">Open</option>
                                        <option value="closed">Closed</option>
                                        <option value="completed">
                                            Completed
                                        </option>
                                    </NativeSelect>
                                </Field>
                            </div>
                            <Field
                                label="Start date (Week 1)"
                                htmlFor="start_date"
                                error={errors.start_date}
                            >
                                <Input type="date" {...field('start_date')} />
                            </Field>
                            <Field
                                label="Number of weeks"
                                htmlFor="weeks"
                                error={errors.weeks}
                            >
                                <Input
                                    type="number"
                                    min={1}
                                    max={30}
                                    {...field('weeks')}
                                />
                            </Field>
                            <div className="grid gap-4 rounded-xl border border-dashed p-3 sm:col-span-3 sm:grid-cols-6">
                                <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase sm:col-span-6">
                                    Attendance sheet details
                                </p>
                                <Field
                                    label="Faculty"
                                    htmlFor="faculty"
                                    error={errors.faculty}
                                    className="sm:col-span-3"
                                >
                                    <Input
                                        {...field('faculty')}
                                        placeholder="Faculty of Science and Technology"
                                    />
                                </Field>
                                <Field
                                    label="Major"
                                    htmlFor="major"
                                    error={errors.major}
                                    className="sm:col-span-3"
                                >
                                    <Input
                                        {...field('major')}
                                        placeholder="e.g. CS"
                                    />
                                </Field>
                                <Field
                                    label="Batch"
                                    htmlFor="batch"
                                    error={errors.batch}
                                    className="sm:col-span-2"
                                >
                                    <Input
                                        {...field('batch')}
                                        placeholder="e.g. 22"
                                    />
                                </Field>
                                <Field
                                    label="Year"
                                    htmlFor="year_level"
                                    error={errors.year_level}
                                    className="sm:col-span-2"
                                >
                                    <Input
                                        {...field('year_level')}
                                        placeholder="e.g. 3"
                                    />
                                </Field>
                                <Field
                                    label="Shift"
                                    htmlFor="shift"
                                    error={errors.shift}
                                    className="sm:col-span-2"
                                >
                                    <NativeSelect {...field('shift')}>
                                        <option value="">
                                            Auto (from time)
                                        </option>
                                        <option>Morning</option>
                                        <option>Afternoon</option>
                                        <option>Evening</option>
                                        <option>Weekend</option>
                                    </NativeSelect>
                                </Field>
                            </div>
                        </div>

                        {/* Timetable editor */}
                        <div className="rounded-2xl border">
                            <div className="flex items-center justify-between border-b bg-muted/50 px-4 py-3">
                                <p className="flex items-center gap-2 text-sm font-semibold">
                                    <CalendarDays className="size-4 text-primary" />{' '}
                                    Weekly timetable
                                    <span className="font-normal text-muted-foreground">
                                        · one course per day
                                    </span>
                                </p>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="secondary"
                                    onClick={addRow}
                                    disabled={form.data.schedules.length >= 7}
                                >
                                    <Plus className="size-4" /> Add day
                                </Button>
                            </div>
                            <div className="hidden grid-cols-[120px_1fr_1fr_180px_92px_36px] gap-3 px-4 pt-3 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase md:grid">
                                <span>Day</span>
                                <span>Course</span>
                                <span>Teacher</span>
                                <span>Time</span>
                                <span>Sessions</span>
                                <span />
                            </div>
                            <div className="grid gap-3 p-4">
                                {form.data.schedules.map((row, i) => {
                                    const rowErr = (k: string) =>
                                        errors[`schedules.${i}.${k}`];

                                    return (
                                        <div
                                            key={i}
                                            className="grid gap-2 rounded-xl border p-3 md:grid-cols-[120px_1fr_1fr_180px_92px_36px] md:items-start md:gap-3 md:border-0 md:p-0"
                                        >
                                            <div>
                                                <NativeSelect
                                                    value={row.day_of_week}
                                                    onChange={(e) =>
                                                        setRow(i, {
                                                            day_of_week:
                                                                e.target.value,
                                                        })
                                                    }
                                                    aria-invalid={
                                                        !!rowErr('day_of_week')
                                                    }
                                                >
                                                    {DAYS.map((d) => (
                                                        <option
                                                            key={d.value}
                                                            value={d.value}
                                                            disabled={
                                                                usedDays.includes(
                                                                    d.value,
                                                                ) &&
                                                                String(
                                                                    d.value,
                                                                ) !==
                                                                    row.day_of_week
                                                            }
                                                        >
                                                            {d.label}
                                                        </option>
                                                    ))}
                                                </NativeSelect>
                                                <InputError
                                                    message={rowErr(
                                                        'day_of_week',
                                                    )}
                                                />
                                            </div>
                                            <div>
                                                <SearchSelect
                                                    value={row.course_id}
                                                    onChange={(courseId) => {
                                                        const course =
                                                            courses.find(
                                                                (c) =>
                                                                    String(
                                                                        c.id,
                                                                    ) ===
                                                                    courseId,
                                                            );
                                                        const keep =
                                                            row.teacher_id &&
                                                            course?.teacher_ids.includes(
                                                                Number(
                                                                    row.teacher_id,
                                                                ),
                                                            );
                                                        const auto =
                                                            course?.teacher_ids
                                                                .length === 1
                                                                ? String(
                                                                      course
                                                                          .teacher_ids[0],
                                                                  )
                                                                : '';
                                                        setRow(i, {
                                                            course_id: courseId,
                                                            teacher_id: keep
                                                                ? row.teacher_id
                                                                : auto,
                                                        });
                                                    }}
                                                    options={
                                                        courseSearchOptions
                                                    }
                                                    placeholder="Select course…"
                                                    searchPlaceholder="Type a code or course name…"
                                                    emptyText="No course found."
                                                    invalid={
                                                        !!rowErr('course_id')
                                                    }
                                                />
                                                <InputError
                                                    message={rowErr(
                                                        'course_id',
                                                    )}
                                                />
                                            </div>
                                            <div>
                                                <SearchSelect
                                                    value={row.teacher_id}
                                                    onChange={(v) =>
                                                        setRow(i, {
                                                            teacher_id: v,
                                                        })
                                                    }
                                                    options={teacherSearchOptions(
                                                        row.course_id,
                                                    )}
                                                    clearLabel="Unassigned"
                                                    placeholder="Unassigned"
                                                    searchPlaceholder="Type a teacher name…"
                                                    emptyText="No teacher found."
                                                    invalid={
                                                        !!rowErr('teacher_id')
                                                    }
                                                />
                                                <InputError
                                                    message={rowErr(
                                                        'teacher_id',
                                                    )}
                                                />
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-1.5">
                                                    <Input
                                                        type="time"
                                                        value={row.start_time}
                                                        onChange={(e) =>
                                                            setRow(i, {
                                                                start_time:
                                                                    e.target
                                                                        .value,
                                                            })
                                                        }
                                                        className="px-2"
                                                    />
                                                    <span className="text-muted-foreground">
                                                        –
                                                    </span>
                                                    <Input
                                                        type="time"
                                                        value={row.end_time}
                                                        onChange={(e) =>
                                                            setRow(i, {
                                                                end_time:
                                                                    e.target
                                                                        .value,
                                                            })
                                                        }
                                                        className="px-2"
                                                        aria-invalid={
                                                            !!rowErr('end_time')
                                                        }
                                                    />
                                                </div>
                                                <InputError
                                                    message={rowErr('end_time')}
                                                />
                                            </div>
                                            <NativeSelect
                                                value={row.sessions}
                                                onChange={(e) =>
                                                    setRow(i, {
                                                        sessions:
                                                            e.target.value,
                                                    })
                                                }
                                                title="Session 1 and Session 2 are split by the break"
                                            >
                                                <option value="2">
                                                    S1 + S2
                                                </option>
                                                <option value="1">
                                                    1 only
                                                </option>
                                            </NativeSelect>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="size-10 text-muted-foreground hover:text-destructive"
                                                onClick={() => removeRow(i)}
                                                aria-label="Remove day"
                                            >
                                                <Trash2 className="size-4" />
                                            </Button>
                                        </div>
                                    );
                                })}
                                {form.data.schedules.length === 0 && (
                                    <p className="py-4 text-center text-sm text-muted-foreground">
                                        No days yet — click “Add day”.
                                    </p>
                                )}
                                <InputError message={errors.schedules} />
                            </div>
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {editing ? 'Save changes' : 'Create class'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

ClassesIndex.layout = {
    breadcrumbs: [{ title: 'Classes', href: '/admin/classes' }],
};
