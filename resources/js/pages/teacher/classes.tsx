import { Head, Link } from '@inertiajs/react';
import { ArrowRight, Clock, MapPin, School, Users } from 'lucide-react';
import { PageHeader } from '@/components/edu/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type ClassItem = {
    id: number;
    name: string;
    room: string | null;
    students: number;
    slots: {
        id: number;
        day: string;
        time: string | null;
        course_code: string;
        course_name: string;
        teacher: string | null;
    }[];
};

export default function TeacherClasses({ classes }: { classes: ClassItem[] }) {
    return (
        <>
            <Head title="My Classes" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    icon={School}
                    title="My Classes"
                    description="Classes where you teach — only your days and courses are shown."
                />
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {classes.map((c) => (
                        <Card key={c.id}>
                            <CardHeader>
                                <CardTitle>{c.name}</CardTitle>
                                <p className="flex items-center gap-3 text-xs text-muted-foreground">
                                    <span className="flex items-center gap-1">
                                        <MapPin className="size-3.5" />{' '}
                                        {c.room ?? 'No room'}
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <Users className="size-3.5" />{' '}
                                        {c.students} students
                                    </span>
                                </p>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                {c.slots.map((s) => (
                                    <div
                                        key={s.id}
                                        className="rounded-lg border bg-secondary/30 px-3 py-2 text-sm"
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="font-semibold">
                                                {s.day}
                                            </span>
                                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                                <Clock className="size-3" />{' '}
                                                {s.time ?? '—'}
                                            </span>
                                        </div>
                                        <p>
                                            <span className="font-mono text-xs font-semibold text-primary">
                                                {s.course_code}
                                            </span>{' '}
                                            {s.course_name}
                                        </p>
                                        {s.teacher && (
                                            <p className="text-xs text-muted-foreground">
                                                Teacher: {s.teacher}
                                            </p>
                                        )}
                                    </div>
                                ))}
                                <div className="flex justify-end pt-2">
                                    <Link
                                        href={`/teacher/classes/${c.id}`}
                                        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
                                    >
                                        Open class{' '}
                                        <ArrowRight className="size-4" />
                                    </Link>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                    {classes.length === 0 && (
                        <p className="text-sm text-muted-foreground">
                            No classes have been assigned to you yet.
                        </p>
                    )}
                </div>
            </div>
        </>
    );
}

TeacherClasses.layout = {
    breadcrumbs: [{ title: 'My Classes', href: '/teacher/classes' }],
};
