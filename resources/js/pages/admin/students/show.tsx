import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, UserRound } from 'lucide-react';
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

type Props = {
    student: {
        id: number;
        student_code: string;
        gender: string | null;
        date_of_birth: string | null;
        phone: string | null;
        address: string | null;
        guardian_name: string | null;
        guardian_phone: string | null;
        enrollment_date: string | null;
        status: string;
        user: { id: number; name: string; email: string };
    };
    classes: {
        id: number;
        class_id: number;
        name: string;
        term: string;
        status: string;
        attendance: number | null;
        courses: {
            course_id: number;
            day: string;
            code: string;
            name: string;
            teacher: string | null;
            total: number | null;
            letter: string | null;
        }[];
    }[];
    gpa: number;
};

function Info({ label, value }: { label: string; value?: string | null }) {
    return (
        <div>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-sm font-medium capitalize">{value || '—'}</dd>
        </div>
    );
}

export default function StudentShow({ student, classes, gpa }: Props) {
    return (
        <>
            <Head title={student.user.name} />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    icon={UserRound}
                    title={student.user.name}
                    description={`${student.student_code} · ${student.user.email}`}
                    actions={
                        <Button variant="outline" asChild>
                            <Link href="/admin/students">
                                <ArrowLeft className="size-4" /> Back
                            </Link>
                        </Button>
                    }
                />

                <div className="grid gap-4 lg:grid-cols-3">
                    <Card>
                        <CardHeader>
                            <CardTitle>Profile</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <dl className="grid grid-cols-2 gap-4">
                                <div>
                                    <dt className="text-xs text-muted-foreground">
                                        Status
                                    </dt>
                                    <dd>
                                        <StatusBadge status={student.status} />
                                    </dd>
                                </div>
                                <Info label="GPA" value={gpa.toFixed(2)} />
                                <Info label="Gender" value={student.gender} />
                                <Info
                                    label="Date of birth"
                                    value={student.date_of_birth}
                                />
                                <Info label="Phone" value={student.phone} />
                                <Info label="Address" value={student.address} />
                                <Info
                                    label="Guardian"
                                    value={student.guardian_name}
                                />
                                <Info
                                    label="Guardian phone"
                                    value={student.guardian_phone}
                                />
                                <Info
                                    label="Enrolled since"
                                    value={student.enrollment_date}
                                />
                            </dl>
                        </CardContent>
                    </Card>

                    <div className="space-y-4 lg:col-span-2">
                        {classes.map((c) => (
                            <Card key={c.id} className="gap-0 py-0">
                                <CardHeader className="flex flex-row items-center justify-between border-b py-4">
                                    <div>
                                        <CardTitle>
                                            <Link
                                                href={`/admin/classes/${c.class_id}`}
                                                className="hover:underline"
                                            >
                                                {c.name}
                                            </Link>
                                        </CardTitle>
                                        <p className="text-xs text-muted-foreground">
                                            {c.term} · Attendance{' '}
                                            {c.attendance === null
                                                ? '—'
                                                : `${c.attendance}%`}
                                        </p>
                                    </div>
                                    <StatusBadge status={c.status} />
                                </CardHeader>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Day</TableHead>
                                            <TableHead>Course</TableHead>
                                            <TableHead>Teacher</TableHead>
                                            <TableHead>Total</TableHead>
                                            <TableHead>Grade</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {c.courses.map((co) => (
                                            <TableRow key={co.course_id}>
                                                <TableCell className="text-xs text-muted-foreground">
                                                    {co.day}
                                                </TableCell>
                                                <TableCell>
                                                    <span className="font-mono text-xs font-semibold text-primary">
                                                        {co.code}
                                                    </span>{' '}
                                                    {co.name}
                                                </TableCell>
                                                <TableCell>
                                                    {co.teacher ?? '—'}
                                                </TableCell>
                                                <TableCell className="tabular-nums">
                                                    {co.total ?? '—'}
                                                </TableCell>
                                                <TableCell>
                                                    <GradeBadge
                                                        letter={co.letter}
                                                    />
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </Card>
                        ))}
                        {classes.length === 0 && (
                            <Card>
                                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                                    Not enrolled in any class yet.
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

StudentShow.layout = {
    breadcrumbs: [
        { title: 'Students', href: '/admin/students' },
        { title: 'Profile', href: '#' },
    ],
};
