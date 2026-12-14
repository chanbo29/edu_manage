import { Head } from '@inertiajs/react';
import { ClipboardList } from 'lucide-react';
import { EmptyRow } from '@/components/edu/empty-state';
import { PageHeader } from '@/components/edu/page-header';
import { StatusBadge } from '@/components/edu/status-badge';
import { Card, CardContent } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

type Props = {
    summary: { present: number; absent: number; late: number; excused: number };
    rate: number;
    records: {
        id: number;
        date: string;
        status: string;
        remarks: string | null;
        course: string;
    }[];
};

export default function MyAttendance({ summary, rate, records }: Props) {
    const tiles = [
        { label: 'Attendance rate', value: `${rate}%` },
        { label: 'Present', value: summary.present },
        { label: 'Late', value: summary.late },
        { label: 'Absent', value: summary.absent },
        { label: 'Excused', value: summary.excused },
    ];

    return (
        <>
            <Head title="My Attendance" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    icon={ClipboardList}
                    title="My Attendance"
                    description="Late arrivals count as attended."
                />
                <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
                    {tiles.map((t) => (
                        <Card key={t.label} className="gap-0 py-4">
                            <CardContent className="px-4">
                                <p className="text-xs text-muted-foreground">
                                    {t.label}
                                </p>
                                <p className="text-2xl font-semibold tabular-nums">
                                    {t.value}
                                </p>
                            </CardContent>
                        </Card>
                    ))}
                </div>
                <Card className="gap-0 py-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Course</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Remarks</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {records.map((r) => (
                                <TableRow key={r.id}>
                                    <TableCell className="tabular-nums">
                                        {r.date}
                                    </TableCell>
                                    <TableCell>{r.course}</TableCell>
                                    <TableCell>
                                        <StatusBadge status={r.status} />
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">
                                        {r.remarks ?? ''}
                                    </TableCell>
                                </TableRow>
                            ))}
                            {records.length === 0 && (
                                <EmptyRow
                                    colSpan={4}
                                    text="No attendance records yet."
                                />
                            )}
                        </TableBody>
                    </Table>
                </Card>
            </div>
        </>
    );
}

MyAttendance.layout = {
    breadcrumbs: [{ title: 'My Attendance', href: '/my/attendance' }],
};
