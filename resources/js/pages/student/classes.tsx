import { Head } from '@inertiajs/react';
import { CalendarDays, Clock, Mail, School, UserRound } from 'lucide-react';
import { PageHeader } from '@/components/edu/page-header';
import { StatusBadge } from '@/components/edu/status-badge';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

type ClassItem = {
    id: number;
    status: string;
    enrolled_at: string | null;
    name: string;
    room: string | null;
    term: string;
    timetable: {
        id: number;
        day_of_week: number;
        day: string;
        time: string | null;
        course_code: string;
        course_name: string;
        credits: number;
        teacher: string | null;
        teacher_email: string | null;
    }[];
};

export default function MyClasses({
    classes,
    today,
}: {
    classes: ClassItem[];
    today: number;
}) {
    return (
        <>
            <Head title="My Timetable" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    icon={School}
                    title="My Timetable"
                    description="Your class and what you study each day."
                />

                {classes.map((c) => (
                    <Card key={c.id} className="gap-0 py-0">
                        <CardHeader className="flex flex-row items-center justify-between border-b py-4">
                            <div>
                                <CardTitle className="flex items-center gap-2">
                                    <CalendarDays className="size-4 text-primary" />{' '}
                                    {c.name}
                                </CardTitle>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    {c.term} · {c.room ?? 'No room'} · since{' '}
                                    {c.enrolled_at}
                                </p>
                            </div>
                            <StatusBadge status={c.status} />
                        </CardHeader>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Day</TableHead>
                                    <TableHead>Time</TableHead>
                                    <TableHead>Course</TableHead>
                                    <TableHead>Credits</TableHead>
                                    <TableHead>Teacher</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {c.timetable.map((t) => (
                                    <TableRow
                                        key={t.id}
                                        className={cn(
                                            t.day_of_week === today &&
                                                'bg-primary/5',
                                        )}
                                    >
                                        <TableCell className="font-semibold">
                                            {t.day}
                                            {t.day_of_week === today && (
                                                <span className="ml-2 rounded-full bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground">
                                                    Today
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            <span className="flex items-center gap-1.5">
                                                <Clock className="size-3.5" />{' '}
                                                {t.time ?? '—'}
                                            </span>
                                        </TableCell>
                                        <TableCell>
                                            <span className="font-mono text-xs font-semibold text-primary">
                                                {t.course_code}
                                            </span>{' '}
                                            <span className="font-medium">
                                                {t.course_name}
                                            </span>
                                        </TableCell>
                                        <TableCell className="tabular-nums">
                                            {t.credits}
                                        </TableCell>
                                        <TableCell>
                                            <p className="flex items-center gap-1.5">
                                                <UserRound className="size-3.5 text-muted-foreground" />{' '}
                                                {t.teacher ?? 'TBA'}
                                            </p>
                                            {t.teacher_email && (
                                                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                                    <Mail className="size-3" />{' '}
                                                    {t.teacher_email}
                                                </p>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </Card>
                ))}
                {classes.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                        You are not in a class yet.
                    </p>
                )}
            </div>
        </>
    );
}

MyClasses.layout = {
    breadcrumbs: [{ title: 'My Timetable', href: '/my/classes' }],
};
