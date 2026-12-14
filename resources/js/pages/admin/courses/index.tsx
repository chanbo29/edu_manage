import { Head, useForm } from '@inertiajs/react';
import { BookOpen, Pencil, Plus } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import type { Course, Paginated } from '@/types/edu';

type Props = {
    courses: Paginated<Course>;
    filters: { search: string };
};

const emptyForm = {
    code: '',
    name: '',
    description: '',
    credits: '3',
    status: 'active',
};

export default function CoursesIndex({ courses, filters }: Props) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Course | null>(null);
    const form = useForm({ ...emptyForm });

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData({ ...emptyForm });
        setOpen(true);
    };

    const openEdit = (c: Course) => {
        setEditing(c);
        form.clearErrors();
        form.setData({
            code: c.code,
            name: c.name,
            description: c.description ?? '',
            credits: String(c.credits),
            status: c.status,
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
            form.put(`/admin/courses/${editing.id}`, options);
        } else {
            form.post('/admin/courses', options);
        }
    };

    return (
        <>
            <Head title="Courses" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    icon={BookOpen}
                    title="Courses"
                    description="Subjects offered by the school. Each course can have many classes."
                    actions={
                        <Button onClick={openCreate}>
                            <Plus className="size-4" /> Add course
                        </Button>
                    }
                />

                <Card className="gap-0 py-0">
                    <div className="border-b p-4">
                        <SearchInput
                            url="/admin/courses"
                            value={filters.search}
                            placeholder="Search code or name…"
                        />
                    </div>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Code</TableHead>
                                <TableHead>Course</TableHead>
                                <TableHead>Credits</TableHead>
                                <TableHead>Classes</TableHead>
                                <TableHead>Teachers</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {courses.data.map((c) => (
                                <TableRow key={c.id}>
                                    <TableCell className="font-mono text-xs font-semibold">
                                        {c.code}
                                    </TableCell>
                                    <TableCell className="whitespace-normal">
                                        <p className="font-medium">{c.name}</p>
                                        <p className="line-clamp-1 max-w-md text-xs text-muted-foreground">
                                            {c.description}
                                        </p>
                                    </TableCell>
                                    <TableCell className="tabular-nums">
                                        {c.credits}
                                    </TableCell>
                                    <TableCell className="tabular-nums">
                                        {c.classes_count}
                                    </TableCell>
                                    <TableCell className="whitespace-normal">
                                        <div className="flex max-w-xs flex-wrap gap-1">
                                            {(c.teachers ?? []).map((t) => (
                                                <span
                                                    key={t.id}
                                                    className="rounded-md bg-secondary px-1.5 py-0.5 text-xs font-medium text-secondary-foreground"
                                                >
                                                    {t.name}
                                                </span>
                                            ))}
                                            {(c.teachers ?? []).length ===
                                                0 && (
                                                <span className="text-xs text-muted-foreground">
                                                    —
                                                </span>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <StatusBadge status={c.status} />
                                    </TableCell>
                                    <TableCell className="text-right">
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
                                            url={`/admin/courses/${c.id}`}
                                            title={`Delete ${c.code}?`}
                                            description="Courses that still have classes cannot be deleted."
                                        />
                                    </TableCell>
                                </TableRow>
                            ))}
                            {courses.data.length === 0 && (
                                <EmptyRow colSpan={7} />
                            )}
                        </TableBody>
                    </Table>
                    <div className="border-t p-4">
                        <Pagination meta={courses} />
                    </div>
                </Card>
            </div>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>
                            {editing ? 'Edit course' : 'Add course'}
                        </DialogTitle>
                        <DialogDescription>
                            Course details and credit value.
                        </DialogDescription>
                    </DialogHeader>
                    <form
                        onSubmit={submit}
                        className="grid gap-4 sm:grid-cols-2"
                    >
                        <Field
                            label="Code"
                            htmlFor="code"
                            error={form.errors.code}
                        >
                            <Input
                                id="code"
                                value={form.data.code}
                                onChange={(e) =>
                                    form.setData(
                                        'code',
                                        e.target.value.toUpperCase(),
                                    )
                                }
                                required
                            />
                        </Field>
                        <Field
                            label="Credits"
                            htmlFor="credits"
                            error={form.errors.credits}
                        >
                            <Input
                                id="credits"
                                type="number"
                                min={1}
                                max={10}
                                value={form.data.credits}
                                onChange={(e) =>
                                    form.setData('credits', e.target.value)
                                }
                                required
                            />
                        </Field>
                        <Field
                            label="Name"
                            htmlFor="name"
                            error={form.errors.name}
                            className="sm:col-span-2"
                        >
                            <Input
                                id="name"
                                value={form.data.name}
                                onChange={(e) =>
                                    form.setData('name', e.target.value)
                                }
                                required
                            />
                        </Field>
                        <Field
                            label="Description"
                            htmlFor="description"
                            error={form.errors.description}
                            className="sm:col-span-2"
                        >
                            <Textarea
                                id="description"
                                value={form.data.description}
                                onChange={(e) =>
                                    form.setData('description', e.target.value)
                                }
                                rows={3}
                            />
                        </Field>
                        <Field
                            label="Status"
                            htmlFor="status"
                            error={form.errors.status}
                        >
                            <NativeSelect
                                id="status"
                                value={form.data.status}
                                onChange={(e) =>
                                    form.setData('status', e.target.value)
                                }
                            >
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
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
                                {editing ? 'Save changes' : 'Create course'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

CoursesIndex.layout = {
    breadcrumbs: [{ title: 'Courses', href: '/admin/courses' }],
};
