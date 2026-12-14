import { Head, router } from '@inertiajs/react';
import { History } from 'lucide-react';
import { EmptyRow } from '@/components/edu/empty-state';
import { PageHeader } from '@/components/edu/page-header';
import { Pagination } from '@/components/edu/pagination';
import { SearchInput } from '@/components/edu/search-input';
import { Card } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/native-select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import type { ActivityLog, Paginated } from '@/types/edu';

type Props = {
    logs: Paginated<ActivityLog>;
    filters: { search: string; action: string };
    actions: string[];
};

export default function ActivityLogsIndex({ logs, filters, actions }: Props) {
    return (
        <>
            <Head title="Activity Logs" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    icon={History}
                    title="Activity Logs"
                    description="Audit trail of every change made in the Western University portal."
                />
                <Card className="gap-0 py-0">
                    <div className="flex flex-col gap-3 border-b p-4 sm:flex-row">
                        <SearchInput
                            url="/admin/activity-logs"
                            value={filters.search}
                            params={{ action: filters.action || undefined }}
                            placeholder="Search description…"
                        />
                        <NativeSelect
                            className="sm:w-44"
                            value={filters.action}
                            onChange={(e) =>
                                router.get(
                                    '/admin/activity-logs',
                                    {
                                        search: filters.search || undefined,
                                        action: e.target.value || undefined,
                                    },
                                    { preserveState: true, replace: true },
                                )
                            }
                        >
                            <option value="">All actions</option>
                            {actions.map((a) => (
                                <option
                                    key={a}
                                    value={a}
                                    className="capitalize"
                                >
                                    {a}
                                </option>
                            ))}
                        </NativeSelect>
                    </div>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>When</TableHead>
                                <TableHead>User</TableHead>
                                <TableHead>Action</TableHead>
                                <TableHead>Description</TableHead>
                                <TableHead>IP</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {logs.data.map((log) => (
                                <TableRow key={log.id}>
                                    <TableCell className="text-xs tabular-nums">
                                        {new Date(
                                            log.created_at,
                                        ).toLocaleString()}
                                    </TableCell>
                                    <TableCell>
                                        {log.user?.name ?? 'System'}
                                    </TableCell>
                                    <TableCell>
                                        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                                            {log.action}
                                        </span>
                                    </TableCell>
                                    <TableCell className="whitespace-normal">
                                        {log.description}
                                    </TableCell>
                                    <TableCell className="font-mono text-xs text-muted-foreground">
                                        {log.ip_address ?? '—'}
                                    </TableCell>
                                </TableRow>
                            ))}
                            {logs.data.length === 0 && <EmptyRow colSpan={5} />}
                        </TableBody>
                    </Table>
                    <div className="border-t p-4">
                        <Pagination meta={logs} />
                    </div>
                </Card>
            </div>
        </>
    );
}

ActivityLogsIndex.layout = {
    breadcrumbs: [{ title: 'Activity Logs', href: '/admin/activity-logs' }],
};
