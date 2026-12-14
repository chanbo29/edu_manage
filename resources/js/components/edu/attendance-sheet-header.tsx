export type SheetHeader = {
    faculty: string | null;
    major: string | null;
    lecturer: string | null;
    subject: string | null;
    room: string | null;
    shift: string | null;
    time: string | null;
    batch: string | null;
    year: string | null;
    semester: string;
    academic_year: string;
    class_name: string;
    term_start: string;
    term_end: string;
    makeup_from: string | null;
    makeup_to: string | null;
};

/** "2026-08-17" → "August 17, 2026" */
const longDate = (iso: string) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
    });

function Cell({
    label,
    value,
    className = '',
}: {
    label: string;
    value: string | null;
    className?: string;
}) {
    return (
        <div className={`flex items-baseline gap-1.5 px-3 py-1.5 ${className}`}>
            <span className="font-semibold whitespace-nowrap">{label}:</span>
            <span className="truncate font-bold text-[#2b2a8a] dark:text-indigo-300">
                {value || (
                    <span className="font-normal text-muted-foreground">—</span>
                )}
            </span>
        </div>
    );
}

/**
 * Top of the Students' Attendance Sheet, laid out like the Western University
 * paper register: crest + title, then a bordered information table.
 */
export function AttendanceSheetHeader({ header }: { header: SheetHeader }) {
    return (
        <div className="border-b bg-card px-4 pt-5 pb-4 font-serif text-[13px] text-foreground">
            {/* Crest + title */}
            <div className="relative mb-4 flex min-h-20 items-center justify-center">
                <div className="absolute top-0 left-0 flex flex-col items-center">
                    <img
                        src="/images/wu-crest.webp"
                        alt="Western University"
                        className="h-16 w-auto"
                    />
                    <span className="mt-0.5 font-sans text-[8px] font-bold tracking-wide text-[#2b2a8a] uppercase dark:text-indigo-300">
                        Western University
                    </span>
                </div>
                <div className="text-center">
                    <h2 className="text-2xl font-bold tracking-tight md:text-[1.7rem]">
                        Students' Attendance Sheet
                    </h2>
                    <p className="font-bold">
                        Academic Year: {header.academic_year}
                    </p>
                </div>
            </div>

            {/* Information table */}
            <div className="grid overflow-hidden border border-foreground/70 lg:grid-cols-[1.15fr_1fr]">
                {/* Left: faculty / major / term */}
                <div className="flex flex-col border-b border-foreground/70 lg:border-r lg:border-b-0">
                    <p className="border-b border-foreground/30 px-3 py-1.5 text-[15px] font-bold text-[#2b2a8a] dark:text-indigo-300">
                        {header.faculty || 'Faculty of Science and Technology'}
                    </p>
                    <p className="border-b border-foreground/30 px-3 py-1.5 text-[15px] font-bold text-[#2b2a8a] dark:text-indigo-300">
                        Major: {header.major || '—'}
                    </p>
                    <div className="flex flex-1 flex-col items-end justify-center gap-0.5 px-3 py-2 text-[#2b2a8a] dark:text-indigo-300">
                        <p>Term Starts: {longDate(header.term_start)}</p>
                        <p>Term Ends: {longDate(header.term_end)}</p>
                        {header.makeup_from && (
                            <p className="font-semibold text-red-600 dark:text-red-400">
                                Make-up class{' '}
                                {header.makeup_from === header.makeup_to
                                    ? 'on'
                                    : 'from'}{' '}
                                {longDate(header.makeup_from)}
                                {header.makeup_to &&
                                    header.makeup_to !== header.makeup_from && (
                                        <>, to {longDate(header.makeup_to)}</>
                                    )}
                            </p>
                        )}
                    </div>
                </div>

                {/* Right: lecturer / subject / room / shift / batch / year / semester / time */}
                <div className="grid grid-cols-6 text-[13px]">
                    <Cell
                        label="Lecturer"
                        value={header.lecturer}
                        className="col-span-3 border-r border-b border-foreground/30"
                    />
                    <Cell
                        label="Room"
                        value={header.room}
                        className="col-span-3 justify-center border-b border-foreground/30"
                    />
                    <Cell
                        label="Subject"
                        value={header.subject}
                        className="col-span-3 border-r border-b border-foreground/30"
                    />
                    <Cell
                        label="Shift"
                        value={header.shift}
                        className="col-span-3 justify-center border-b border-foreground/30"
                    />
                    <Cell
                        label="Class"
                        value={header.class_name}
                        className="col-span-3 border-r border-foreground/30"
                    />
                    <div className="col-span-3 grid grid-cols-3">
                        <Cell
                            label="Batch"
                            value={header.batch}
                            className="border-r border-foreground/30"
                        />
                        <Cell
                            label="Year"
                            value={header.year}
                            className="border-r border-foreground/30"
                        />
                        <Cell
                            label="Sem"
                            value={header.semester.replace('Semester ', '')}
                        />
                    </div>
                    <Cell
                        label="Time"
                        value={header.time}
                        className="col-span-6 justify-center border-t border-foreground/30"
                    />
                </div>
            </div>
        </div>
    );
}
