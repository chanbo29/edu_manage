import { Head } from '@inertiajs/react';
import { Award, GraduationCap } from 'lucide-react';
import { EmptyRow } from '@/components/edu/empty-state';
import { PageHeader } from '@/components/edu/page-header';
import { GradeBadge } from '@/components/edu/status-badge';
import { Card } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

type GradeRow = {
    id: number;
    course_code: string;
    course_name: string;
    credits: number;
    semester: string;
    attendance_score: number | null;
    assignment_score: number | null;
    midterm_score: number | null;
    final_score: number | null;
    total_score: number | null;
    letter_grade: string | null;
    remarks: string | null;
};

const show = (v: number | null) => (v === null ? '—' : v);

export default function MyGrades({
    grades,
    gpa,
}: {
    grades: GradeRow[];
    gpa: number;
}) {
    return (
        <>
            <Head title="My Grades" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    icon={GraduationCap}
                    title="My Grades"
                    description="Attendance /10 · Assignment /20 · Midterm /30 · Final /40"
                    actions={
                        <div className="flex items-center gap-2 rounded-lg border px-4 py-2">
                            <Award className="size-5 text-primary" />
                            <span className="text-sm text-muted-foreground">
                                GPA
                            </span>
                            <span className="text-xl font-semibold tabular-nums">
                                {gpa.toFixed(2)}
                            </span>
                        </div>
                    }
                />
                <Card className="gap-0 py-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Course</TableHead>
                                <TableHead>Credits</TableHead>
                                <TableHead className="text-center">
                                    Attend.
                                </TableHead>
                                <TableHead className="text-center">
                                    Assign.
                                </TableHead>
                                <TableHead className="text-center">
                                    Midterm
                                </TableHead>
                                <TableHead className="text-center">
                                    Final
                                </TableHead>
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
                            {grades.map((g) => (
                                <TableRow key={g.id}>
                                    <TableCell>
                                        <p className="font-medium">
                                            {g.course_name}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {g.course_code} · {g.semester}
                                        </p>
                                    </TableCell>
                                    <TableCell className="tabular-nums">
                                        {g.credits}
                                    </TableCell>
                                    <TableCell className="text-center tabular-nums">
                                        {show(g.attendance_score)}
                                    </TableCell>
                                    <TableCell className="text-center tabular-nums">
                                        {show(g.assignment_score)}
                                    </TableCell>
                                    <TableCell className="text-center tabular-nums">
                                        {show(g.midterm_score)}
                                    </TableCell>
                                    <TableCell className="text-center tabular-nums">
                                        {show(g.final_score)}
                                    </TableCell>
                                    <TableCell className="text-center font-semibold tabular-nums">
                                        {show(g.total_score)}
                                    </TableCell>
                                    <TableCell className="text-center">
                                        <GradeBadge letter={g.letter_grade} />
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">
                                        {g.remarks ?? ''}
                                    </TableCell>
                                </TableRow>
                            ))}
                            {grades.length === 0 && (
                                <EmptyRow colSpan={9} text="No grades yet." />
                            )}
                        </TableBody>
                    </Table>
                </Card>
            </div>
        </>
    );
}

MyGrades.layout = {
    breadcrumbs: [{ title: 'My Grades', href: '/my/grades' }],
};
