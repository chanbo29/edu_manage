import { Head, Link, router, useForm } from '@inertiajs/react';
import { Eye, Pencil, Plus, Users } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ConfirmDelete } from '@/components/edu/confirm-delete';
import { EmptyRow } from '@/components/edu/empty-state';
import { Field } from '@/components/edu/field';
import { PageHeader } from '@/components/edu/page-header';
import { Pagination } from '@/components/edu/pagination';
import { SearchInput } from '@/components/edu/search-input';
import { StatusBadge } from '@/components/edu/status-badge';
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
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import type { Paginated, Student } from '@/types/edu';

type Props = {
    students: Paginated<Student>;
    filters: { search: string; status: string };
    nextCode: string;
};

const emptyForm = {
    name: '',
    email: '',
    password: '',
    student_code: '',
    gender: '',
    date_of_birth: '',
    phone: '',
    address: '',
    guardian_name: '',
    guardian_phone: '',
    enrollment_date: '',
    status: 'active',
};

export default function StudentsIndex({ students, filters, nextCode }: Props) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Student | null>(null);
    const form = useForm({ ...emptyForm });

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData({
            ...emptyForm,
            student_code: nextCode,
            enrollment_date: new Date().toISOString().slice(0, 10),
        });
        setOpen(true);
    };

    const openEdit = (s: Student) => {
        setEditing(s);
        form.clearErrors();
        form.setData({
            name: s.user.name,
            email: s.user.email ?? '',
            password: '',
            student_code: s.student_code,
            gender: s.gender ?? '',
            date_of_birth: s.date_of_birth ?? '',
            phone: s.phone ?? '',
            address: s.address ?? '',
            guardian_name: s.guardian_name ?? '',
            guardian_phone: s.guardian_phone ?? '',
            enrollment_date: s.enrollment_date ?? '',
            status: s.status,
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
            form.put(`/admin/students/${editing.id}`, options);
        } else {
            form.post('/admin/students', options);
        }
    };

    const field = (key: keyof typeof emptyForm) => ({
        id: key,
        value: form.data[key],
        onChange: (
            e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
        ) => form.setData(key, e.target.value),
        'aria-invalid': !!form.errors[key],
    });

    return (
        <>
            <Head title="Students" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    icon={Users}
                    title="Students"
                    description="Manage student records and their login accounts."
                    actions={
                        <Button onClick={openCreate}>
                            <Plus className="size-4" /> Add student
                        </Button>
                    }
                />

                <Card className="gap-0 py-0">
                    <div className="flex flex-col gap-3 border-b p-4 sm:flex-row">
                        <SearchInput
                            url="/admin/students"
                            value={filters.search}
                            params={{ status: filters.status || undefined }}
                            placeholder="Search name, email, ID…"
                        />
                        <NativeSelect
                            className="sm:w-44"
                            value={filters.status}
                            onChange={(e) =>
                                router.get(
                                    '/admin/students',
                                    {
                                        search: filters.search || undefined,
                                        status: e.target.value || undefined,
                                    },
                                    { preserveState: true, replace: true },
                                )
                            }
                        >
                            <option value="">All statuses</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                            <option value="graduated">Graduated</option>
                            <option value="suspended">Suspended</option>
                        </NativeSelect>
                    </div>

                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Student ID</TableHead>
                                <TableHead>Name</TableHead>
                                <TableHead>Gender</TableHead>
                                <TableHead>Phone</TableHead>
                                <TableHead>Classes</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {students.data.map((s) => (
                                <TableRow key={s.id}>
                                    <TableCell className="font-mono text-xs">
                                        {s.student_code}
                                    </TableCell>
                                    <TableCell>
                                        <p className="font-medium">
                                            {s.user.name}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {s.user.email}
                                        </p>
                                    </TableCell>
                                    <TableCell className="capitalize">
                                        {s.gender ?? '—'}
                                    </TableCell>
                                    <TableCell>{s.phone ?? '—'}</TableCell>
                                    <TableCell className="tabular-nums">
                                        {s.enrollments_count}
                                    </TableCell>
                                    <TableCell>
                                        <StatusBadge status={s.status} />
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-8"
                                            asChild
                                        >
                                            <Link
                                                href={`/admin/students/${s.id}`}
                                                aria-label="View"
                                            >
                                                <Eye className="size-4" />
                                            </Link>
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-8"
                                            onClick={() => openEdit(s)}
                                            aria-label="Edit"
                                        >
                                            <Pencil className="size-4" />
                                        </Button>
                                        <ConfirmDelete
                                            url={`/admin/students/${s.id}`}
                                            title={`Delete ${s.user.name}?`}
                                            description="This removes the student, their login account, enrollments, grades and attendance."
                                        />
                                    </TableCell>
                                </TableRow>
                            ))}
                            {students.data.length === 0 && (
                                <EmptyRow colSpan={7} />
                            )}
                        </TableBody>
                    </Table>
                    <div className="border-t p-4">
                        <Pagination meta={students} />
                    </div>
                </Card>
            </div>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>
                            {editing ? 'Edit student' : 'Add student'}
                        </DialogTitle>
                        <DialogDescription>
                            {editing
                                ? 'Leave the password blank to keep it unchanged.'
                                : 'A login account is created so the student can sign in.'}
                        </DialogDescription>
                    </DialogHeader>
                    <form
                        onSubmit={submit}
                        className="grid gap-4 sm:grid-cols-2"
                    >
                        <Field
                            label="Full name"
                            htmlFor="name"
                            error={form.errors.name}
                        >
                            <Input {...field('name')} required />
                        </Field>
                        <Field
                            label="Student ID"
                            htmlFor="student_code"
                            error={form.errors.student_code}
                        >
                            <Input {...field('student_code')} required />
                        </Field>
                        <Field
                            label="Email"
                            htmlFor="email"
                            error={form.errors.email}
                        >
                            <Input type="email" {...field('email')} required />
                        </Field>
                        <Field
                            label="Password"
                            htmlFor="password"
                            error={form.errors.password}
                        >
                            <Input
                                type="password"
                                {...field('password')}
                                placeholder={
                                    editing ? '••••••••' : 'Min. 8 characters'
                                }
                                required={!editing}
                            />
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
                            label="Date of birth"
                            htmlFor="date_of_birth"
                            error={form.errors.date_of_birth}
                        >
                            <Input type="date" {...field('date_of_birth')} />
                        </Field>
                        <Field
                            label="Phone"
                            htmlFor="phone"
                            error={form.errors.phone}
                        >
                            <Input {...field('phone')} />
                        </Field>
                        <Field
                            label="Address"
                            htmlFor="address"
                            error={form.errors.address}
                        >
                            <Input {...field('address')} />
                        </Field>
                        <Field
                            label="Guardian name"
                            htmlFor="guardian_name"
                            error={form.errors.guardian_name}
                        >
                            <Input {...field('guardian_name')} />
                        </Field>
                        <Field
                            label="Guardian phone"
                            htmlFor="guardian_phone"
                            error={form.errors.guardian_phone}
                        >
                            <Input {...field('guardian_phone')} />
                        </Field>
                        <Field
                            label="Enrollment date"
                            htmlFor="enrollment_date"
                            error={form.errors.enrollment_date}
                        >
                            <Input type="date" {...field('enrollment_date')} />
                        </Field>
                        <Field
                            label="Status"
                            htmlFor="status"
                            error={form.errors.status}
                        >
                            <NativeSelect {...field('status')}>
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                                <option value="graduated">Graduated</option>
                                <option value="suspended">Suspended</option>
                            </NativeSelect>
                        </Field>
                        <DialogFooter className="sm:col-span-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {editing ? 'Save changes' : 'Create student'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

StudentsIndex.layout = {
    breadcrumbs: [{ title: 'Students', href: '/admin/students' }],
};
