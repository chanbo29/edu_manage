import { router, useForm } from '@inertiajs/react';
import { CalendarOff, CalendarPlus, Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import type { FormEvent } from 'react';
import { Field } from '@/components/edu/field';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { cn } from '@/lib/utils';

export type LessonChange = {
    id: number;
    type: 'holiday' | 'makeup';
    date: string;
    sessions: number;
    start_time: string | null;
    end_time: string | null;
    note: string | null;
    by: string | null;
};

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    base: string;
    classId: number;
    courseId: number;
    courseLabel: string;
    changes: LessonChange[];
    /** Pre-fill when opened from a date header. */
    preset?: { type: 'holiday' | 'makeup'; date: string } | null;
};

const fmt = (iso: string) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });

export function LessonChangesDialog({
    open,
    onOpenChange,
    base,
    classId,
    courseId,
    courseLabel,
    changes,
    preset,
}: Props) {
    const form = useForm({
        course_id: courseId,
        type: (preset?.type ?? 'holiday') as 'holiday' | 'makeup',
        date: preset?.date ?? '',
        sessions: '2',
        start_time: '',
        end_time: '',
        note: '',
    });
    const errors = form.errors as Record<string, string | undefined>;

    // Reset the form each time the dialog opens (it is opened from the sheet).
    useEffect(() => {
        if (!open) return;
        form.clearErrors();
        form.setData({
            course_id: courseId,
            type: preset?.type ?? 'holiday',
            date: preset?.date ?? '',
            sessions: '2',
            start_time: '',
            end_time: '',
            note: '',
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, preset, courseId]);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(`${base}/classes/${classId}/lesson-changes`, {
            preserveScroll: true,
            onSuccess: () =>
                form.reset('date', 'note', 'start_time', 'end_time'),
        });
    };

    const remove = (c: LessonChange) =>
        router.delete(`${base}/lesson-changes/${c.id}`, {
            preserveScroll: true,
        });

    const isMakeup = form.data.type === 'makeup';

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Holidays & make-up classes</DialogTitle>
                    <DialogDescription>{courseLabel}</DialogDescription>
                </DialogHeader>

                <form
                    onSubmit={submit}
                    className="grid gap-4 rounded-2xl border bg-secondary/30 p-4"
                >
                    <div className="grid grid-cols-2 gap-2">
                        {(
                            [
                                {
                                    type: 'holiday',
                                    label: 'Holiday',
                                    hint: 'Cancel a normal lesson',
                                    icon: CalendarOff,
                                },
                                {
                                    type: 'makeup',
                                    label: 'Make-up class',
                                    hint: 'Add an extra lesson day',
                                    icon: CalendarPlus,
                                },
                            ] as const
                        ).map((o) => (
                            <button
                                key={o.type}
                                type="button"
                                onClick={() => form.setData('type', o.type)}
                                className={cn(
                                    'flex items-start gap-2 rounded-xl border bg-card p-3 text-left transition-colors',
                                    form.data.type === o.type
                                        ? 'border-primary ring-2 ring-primary/20'
                                        : 'hover:border-primary/40',
                                )}
                            >
                                <o.icon
                                    className={cn(
                                        'mt-0.5 size-4',
                                        o.type === 'holiday'
                                            ? 'text-amber-600'
                                            : 'text-violet-600',
                                    )}
                                />
                                <span>
                                    <span className="block text-sm font-semibold">
                                        {o.label}
                                    </span>
                                    <span className="block text-xs text-muted-foreground">
                                        {o.hint}
                                    </span>
                                </span>
                            </button>
                        ))}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                            label="Date"
                            htmlFor="lc_date"
                            error={errors.date}
                        >
                            <Input
                                id="lc_date"
                                type="date"
                                value={form.data.date}
                                onChange={(e) =>
                                    form.setData('date', e.target.value)
                                }
                                aria-invalid={!!errors.date}
                                required
                            />
                        </Field>
                        {isMakeup ? (
                            <Field
                                label="Sessions"
                                htmlFor="lc_sessions"
                                error={errors.sessions}
                            >
                                <NativeSelect
                                    id="lc_sessions"
                                    value={form.data.sessions}
                                    onChange={(e) =>
                                        form.setData('sessions', e.target.value)
                                    }
                                >
                                    <option value="2">S1 + S2</option>
                                    <option value="1">1 only</option>
                                </NativeSelect>
                            </Field>
                        ) : (
                            <div />
                        )}
                        {isMakeup && (
                            <Field
                                label="Time (optional)"
                                htmlFor="lc_start"
                                error={errors.start_time ?? errors.end_time}
                                className="sm:col-span-2"
                            >
                                <div className="flex items-center gap-2">
                                    <Input
                                        id="lc_start"
                                        type="time"
                                        value={form.data.start_time}
                                        onChange={(e) =>
                                            form.setData(
                                                'start_time',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    <span className="text-muted-foreground">
                                        –
                                    </span>
                                    <Input
                                        type="time"
                                        value={form.data.end_time}
                                        onChange={(e) =>
                                            form.setData(
                                                'end_time',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                            </Field>
                        )}
                        <Field
                            label="Note (optional)"
                            htmlFor="lc_note"
                            error={errors.note}
                            className="sm:col-span-2"
                        >
                            <Input
                                id="lc_note"
                                value={form.data.note}
                                onChange={(e) =>
                                    form.setData('note', e.target.value)
                                }
                                placeholder={
                                    isMakeup
                                        ? 'e.g. Make-up for Water Festival'
                                        : 'e.g. Water Festival'
                                }
                            />
                        </Field>
                    </div>
                    {errors.course_id && (
                        <p className="text-sm text-destructive">
                            {errors.course_id}
                        </p>
                    )}
                    <div className="flex justify-end">
                        <Button
                            type="submit"
                            disabled={form.processing || !form.data.date}
                        >
                            {isMakeup ? 'Add make-up class' : 'Mark as holiday'}
                        </Button>
                    </div>
                </form>

                <div className="space-y-2">
                    <p className="text-sm font-semibold">
                        Changes for this course
                    </p>
                    {changes.length === 0 && (
                        <p className="text-sm text-muted-foreground">
                            No holidays or make-up classes yet.
                        </p>
                    )}
                    {changes.map((c) => (
                        <div
                            key={c.id}
                            className="flex items-center justify-between gap-3 rounded-xl border p-3 text-sm"
                        >
                            <div className="flex items-center gap-3">
                                <span
                                    className={cn(
                                        'rounded-md px-2 py-0.5 text-xs font-semibold',
                                        c.type === 'holiday'
                                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                            : 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
                                    )}
                                >
                                    {c.type === 'holiday'
                                        ? 'Holiday'
                                        : 'Make-up'}
                                </span>
                                <div>
                                    <p className="font-medium">
                                        {fmt(c.date)}
                                        {c.type === 'makeup' && (
                                            <span className="text-muted-foreground">
                                                {' '}
                                                ·{' '}
                                                {c.sessions === 2
                                                    ? 'S1 + S2'
                                                    : '1 session'}
                                                {c.start_time
                                                    ? ` · ${c.start_time}–${c.end_time ?? ''}`
                                                    : ''}
                                            </span>
                                        )}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {c.note ?? '—'}
                                        {c.by ? ` · by ${c.by}` : ''}
                                    </p>
                                </div>
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-8 text-muted-foreground hover:text-destructive"
                                onClick={() => remove(c)}
                                aria-label="Remove"
                            >
                                <Trash2 className="size-4" />
                            </Button>
                        </div>
                    ))}
                </div>
            </DialogContent>
        </Dialog>
    );
}
