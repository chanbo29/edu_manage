import { Head, useForm } from '@inertiajs/react';
import { KeyRound, Lock, Pencil, Plus, UserRound } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { ConfirmDelete } from '@/components/edu/confirm-delete';
import { EmptyRow } from '@/components/edu/empty-state';
import { Field } from '@/components/edu/field';
import { PageHeader } from '@/components/edu/page-header';
import { Pagination } from '@/components/edu/pagination';
import { SearchInput } from '@/components/edu/search-input';
import { StatusBadge } from '@/components/edu/status-badge';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
import type { CourseOption, Paginated, Teacher } from '@/types/edu';

type Props = {
    teachers: Paginated<Teacher>;
    filters: { search: string };
    nextCode: string;
    courseOptions: CourseOption[];
};

type FormData = {
    teacher_code: string;
    name: string;
    email: string;
    phone: string;
    gender: string;
    specialization: string;
    hire_date: string;
    status: string;
    portal_access: boolean;
    password: string;
    course_ids: number[];
};

const emptyForm: FormData = {
    teacher_code: '',
    name: '',
    email: '',
    phone: '',
    gender: '',
    specialization: '',
    hire_date: '',
    status: 'active',
    portal_access: true,
    password: '',
    course_ids: [],
};

type TextKey = Exclude<keyof FormData, 'portal_access' | 'course_ids'>;

export default function TeachersIndex({
    teachers,
    filters,
    nextCode,
    courseOptions,
}: Props) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Teacher | null>(null);
    const [classFilter, setClassFilter] = useState('');
    const form = useForm<FormData>({ ...emptyForm });

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData({ ...emptyForm, teacher_code: nextCode });
        setClassFilter('');
        setOpen(true);
    };

    const openEdit = (t: Teacher) => {
        setEditing(t);
        form.clearErrors();
        form.setData({
            teacher_code: t.teacher_code,
            name: t.name,
            email: t.email,
            phone: t.phone ?? '',
            gender: t.gender ?? '',
            specialization: t.specialization ?? '',
            hire_date: t.hire_date ?? '',
            status: t.status,
            portal_access: !!t.has_access,
            password: '',
            course_ids: t.course_ids ?? [],
        });
        setClassFilter('');
        setOpen(true);
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => setOpen(false),
        };

        if (editing) {
            form.put(`/admin/teachers/${editing.id}`, options);
        } else {
            form.post('/admin/teachers', options);
        }
    };

    const field = (key: TextKey) => ({
        id: key,
        value: form.data[key],
        onChange: (
            e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
        ) => form.setData(key, e.target.value),
        'aria-invalid': !!form.errors[key],
    });

    const toggleCourse = (id: number) =>
        form.setData(
            'course_ids',
            form.data.course_ids.includes(id)
                ? form.data.course_ids.filter((x) => x !== id)
                : [...form.data.course_ids, id],
        );

    const visibleCourses = useMemo(
        () =>
            courseOptions.filter((c) =>
                `${c.code} ${c.name}`
                    .toLowerCase()
                    .includes(classFilter.toLowerCase()),
            ),
        [courseOptions, classFilter],
    );

    const selectedClassCount = courseOptions
        .filter((c) => form.data.course_ids.includes(c.id))
        .reduce((sum, c) => sum + c.classes_count, 0);

    const needsPassword = form.data.portal_access && !editing?.has_access;

    return (
        <>
            <Head title="Teachers" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    icon={UserRound}
                    title="Teachers"
                    description="Give teachers portal access and choose which courses they manage. They see every class of those courses."
                    actions={
                        <Button onClick={openCreate}>
                            <Plus className="size-4" /> Add teacher
                        </Button>
                    }
                />

                <Card className="gap-0 py-0">
                    <div className="border-b p-4">
                        <SearchInput
                            url="/admin/teachers"
                            value={filters.search}
                            placeholder="Search name, email, subject…"
                        />
                    </div>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Code</TableHead>
                                <TableHead>Name</TableHead>
                                <TableHead>Specialization</TableHead>
                                <TableHead>Manages courses</TableHead>
                                <TableHead>Portal access</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {teachers.data.map((t) => (
                                <TableRow key={t.id}>
                                    <TableCell className="font-mono text-xs">
                                        {t.teacher_code}
                                    </TableCell>
                                    <TableCell>
                                        <p className="font-medium">{t.name}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {t.email}
                                        </p>
                                    </TableCell>
                                    <TableCell>
                                        {t.specialization ?? '—'}
                                    </TableCell>
                                    <TableCell className="whitespace-normal">
                                        <div className="flex max-w-xs flex-wrap gap-1">
                                            {(t.course_names ?? []).map((n) => (
                                                <span
                                                    key={n}
                                                    className="rounded-md bg-secondary px-1.5 py-0.5 text-xs font-medium text-secondary-foreground"
                                                >
                                                    {n}
                                                </span>
                                            ))}
                                            {(t.course_names ?? []).length ===
                                                0 && (
                                                <span className="text-xs text-muted-foreground">
                                                    None assigned
                                                </span>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        {t.has_access ? (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                                <KeyRound className="size-3" />{' '}
                                                Can log in
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                                                <Lock className="size-3" /> No
                                                access
                                            </span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <StatusBadge status={t.status} />
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-8"
                                            onClick={() => openEdit(t)}
                                            aria-label="Edit"
                                        >
                                            <Pencil className="size-4" />
                                        </Button>
                                        <ConfirmDelete
                                            url={`/admin/teachers/${t.id}`}
                                            title={`Delete ${t.name}?`}
                                            description="Their login is removed and their classes become unassigned."
                                        />
                                    </TableCell>
                                </TableRow>
                            ))}
                            {teachers.data.length === 0 && (
                                <EmptyRow colSpan={7} />
                            )}
                        </TableBody>
                    </Table>
                    <div className="border-t p-4">
                        <Pagination meta={teachers} />
                    </div>
                </Card>
            </div>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>
                            {editing ? 'Edit teacher' : 'Add teacher'}
                        </DialogTitle>
                        <DialogDescription>
                            Teacher details, portal access and the courses they
                            manage.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submit} className="grid gap-6">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field
                                label="Teacher code"
                                htmlFor="teacher_code"
                                error={form.errors.teacher_code}
                            >
                                <Input {...field('teacher_code')} required />
                            </Field>
                            <Field
                                label="Full name"
                                htmlFor="name"
                                error={form.errors.name}
                            >
                                <Input {...field('name')} required />
                            </Field>
                            <Field
                                label="Email (used to log in)"
                                htmlFor="email"
                                error={form.errors.email}
                            >
                                <Input
                                    type="email"
                                    {...field('email')}
                                    required
                                />
                            </Field>
                            <Field
                                label="Phone"
                                htmlFor="phone"
                                error={form.errors.phone}
                            >
                                <Input {...field('phone')} />
                            </Field>
                            <Field
                                label="Gender"
                                htmlFor="gender"
                                error={form.errors.gender}
                            >
                                <NativeSelect {...field('gender')}>
                                    <option value="">—</option>
                                    <option value="male">Male</option>
                                    <option value="female">Female</option>
                                    <option value="other">Other</option>
                                </NativeSelect>
                            </Field>
                            <Field
                                label="Specialization"
                                htmlFor="specialization"
                                error={form.errors.specialization}
                            >
                                <Input {...field('specialization')} />
                            </Field>
                            <Field
                                label="Hire date"
                                htmlFor="hire_date"
                                error={form.errors.hire_date}
                            >
                                <Input type="date" {...field('hire_date')} />
                            </Field>
                            <Field
                                label="Status"
                                htmlFor="status"
                                error={form.errors.status}
                            >
                                <NativeSelect {...field('status')}>
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                </NativeSelect>
                            </Field>
                        </div>

                        {/* Portal access */}
                        <div className="rounded-2xl border bg-secondary/30 p-4">
                            <label className="flex cursor-pointer items-start gap-3">
                                <Checkbox
                                    checked={form.data.portal_access}
                                    onCheckedChange={(v) =>
                                        form.setData(
                                            'portal_access',
                                            v === true,
                                        )
                                    }
                                    className="mt-0.5"
                                />
                                <span>
                                    <span className="flex items-center gap-1.5 text-sm font-semibold">
                                        <KeyRound className="size-4 text-primary" />
                                        Give portal access
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                        The teacher can log in with their email
                                        and will only see classes from the
                                        courses selected below.
                                    </span>
                                </span>
                            </label>
                            {form.data.portal_access && (
                                <div className="mt-4 grid gap-1.5 sm:max-w-sm">
                                    <Input
                                        id="password"
                                        type="password"
                                        value={form.data.password}
                                        onChange={(e) =>
                                            form.setData(
                                                'password',
                                                e.target.value,
                                            )
                                        }
                                        placeholder={
                                            needsPassword
                                                ? 'Set a password (min. 8 characters)'
                                                : 'Leave blank to keep current password'
                                        }
                                        required={needsPassword}
                                        aria-invalid={!!form.errors.password}
                                    />
                                    <InputError
                                        message={form.errors.password}
                                    />
                                </div>
                            )}
                        </div>

                        {/* Course assignment */}
                        <div className="grid gap-3">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <p className="text-sm font-semibold">
                                        Courses this teacher manages
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {form.data.course_ids.length} course
                                        {form.data.course_ids.length === 1
                                            ? ''
                                            : 's'}{' '}
                                        selected · gives access to{' '}
                                        {selectedClassCount} class
                                        {selectedClassCount === 1 ? '' : 'es'}
                                    </p>
                                </div>
                                <Input
                                    className="h-9 sm:w-56"
                                    placeholder="Filter courses…"
                                    value={classFilter}
                                    onChange={(e) =>
                                        setClassFilter(e.target.value)
                                    }
                                />
                            </div>
                            <div className="grid max-h-64 gap-2 overflow-y-auto rounded-xl border p-2 sm:grid-cols-2">
                                {visibleCourses.map((c) => {
                                    const checked =
                                        form.data.course_ids.includes(c.id);
                                    const others = c.teachers.filter(
                                        (n) => n !== editing?.name,
                                    );

                                    return (
                                        <label
                                            key={c.id}
                                            className={cn(
                                                'flex cursor-pointer items-start gap-3 rounded-lg border border-transparent p-2.5 text-sm transition-colors hover:bg-accent',
                                                checked &&
                                                    'border-primary/40 bg-primary/5',
                                            )}
                                        >
                                            <Checkbox
                                                checked={checked}
                                                onCheckedChange={() =>
                                                    toggleCourse(c.id)
                                                }
                                                className="mt-0.5"
                                            />
                                            <span className="min-w-0">
                                                <span className="block truncate font-medium">
                                                    <span className="font-mono text-xs text-primary">
                                                        {c.code}
                                                    </span>{' '}
                                                    {c.name}
                                                </span>
                                                <span className="block text-xs text-muted-foreground">
                                                    {c.classes_count} class
                                                    {c.classes_count === 1
                                                        ? ''
                                                        : 'es'}
                                                    {others.length > 0 && (
                                                        <>
                                                            {' '}
                                                            · also:{' '}
                                                            {others.join(', ')}
                                                        </>
                                                    )}
                                                </span>
                                            </span>
                                        </label>
                                    );
                                })}
                                {visibleCourses.length === 0 && (
                                    <p className="p-4 text-sm text-muted-foreground">
                                        No courses found.
                                    </p>
                                )}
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
                                {editing ? 'Save changes' : 'Create teacher'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

TeachersIndex.layout = {
    breadcrumbs: [{ title: 'Teachers', href: '/admin/teachers' }],
};
