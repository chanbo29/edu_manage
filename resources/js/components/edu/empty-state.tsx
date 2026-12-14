import { Inbox } from 'lucide-react';

export function EmptyRow({
    colSpan,
    text = 'No records found.',
}: {
    colSpan: number;
    text?: string;
}) {
    return (
        <tr>
            <td
                colSpan={colSpan}
                className="py-12 text-center text-sm text-muted-foreground"
            >
                <Inbox className="mx-auto mb-2 size-6 opacity-50" />
                {text}
            </td>
        </tr>
    );
}
