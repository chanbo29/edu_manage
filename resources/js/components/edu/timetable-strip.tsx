import { DAYS } from '@/types/edu';
import type { ScheduleSlot } from '@/types/edu';
import { cn } from '@/lib/utils';

/** Compact Mon–Sun strip showing the course code for each day. */
export function TimetableStrip({
    slots,
    showWeekend = false,
}: {
    slots: Pick<ScheduleSlot, 'day_of_week' | 'course_code' | 'teacher'>[];
    showWeekend?: boolean;
}) {
    const hasWeekend = slots.some((s) => s.day_of_week >= 6);
    const days = DAYS.filter((d) => d.value <= 5 || showWeekend || hasWeekend);

    return (
        <div className="flex gap-1">
            {days.map((d) => {
                const slot = slots.find((s) => s.day_of_week === d.value);

                return (
                    <div
                        key={d.value}
                        title={
                            slot
                                ? `${d.label}: ${slot.course_code}${slot.teacher ? ' · ' + slot.teacher : ''}`
                                : `${d.label}: no class`
                        }
                        className={cn(
                            'flex w-14 flex-col items-center rounded-md border px-1 py-1 text-center',
                            slot
                                ? 'border-primary/20 bg-primary/5'
                                : 'border-dashed opacity-50',
                        )}
                    >
                        <span className="text-[10px] font-medium text-muted-foreground uppercase">
                            {d.short}
                        </span>
                        <span className="truncate font-mono text-[11px] font-semibold text-primary">
                            {slot?.course_code ?? '—'}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}
