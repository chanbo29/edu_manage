import { Head, router } from '@inertiajs/react';
import {
    CalendarCheck,
    CalendarCog,
    CloudUpload,
    GraduationCap,
    Info,
    Loader2,
    Search,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { toast } from 'sonner';
import { AttendanceSheetHeader } from '@/components/edu/attendance-sheet-header';
import type { SheetHeader } from '@/components/edu/attendance-sheet-header';
import { LessonChangesDialog } from '@/components/edu/lesson-changes-dialog';
import type { LessonChange } from '@/components/edu/lesson-changes-dialog';
import { PageHeader } from '@/components/edu/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { postJson } from '@/lib/http';
import { cn } from '@/lib/utils';
import type { Option } from '@/types/edu';

/** "Meas Rachana" → "MR" */
function initials(name: string) {
    const parts = name.trim().split(/\s+/);

    return (
        (parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')
    ).toUpperCase();
}

const avatarTone = [
    'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
    'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
    'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
    'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
    'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300',
];

type Status = 'present' | 'excused' | 'absent' | 'late';

type Session = {
    key: string; // "2026-11-02#1"
    date: string;
    session: number; // 1 or 2 (before / after the break)
    week: number;
    day: number;
    held: boolean;
    future: boolean;
    holiday: boolean;
    makeup: boolean;
    note: string | null;
};

type StudentRow = {
    no: number;
    enrollment_id: number;
    student_code: string;
    name: string;
    gender: string | null;
    marks: Record<string, Status>;
    totals: { P: number; E: number; U: number };
    score: number;
};

type Props = {
    classes: Option[];
    classId: number | null;
    courses: Option[];
    courseId: number | null;
    base: string;
    canEdit: boolean;
    term: { start: string; weeks: number; start_is_set: boolean } | null;
    sessions: Session[];
    students: StudentRow[];
    changes: LessonChange[];
    header: SheetHeader | null;
    today: string;
};

/** Excel-style codes. */
const CODE: Record<Status, string> = {
    present: 'P',
    excused: 'E',
    absent: 'U',
    late: 'L',
};
const FROM_KEY: Record<string, Status> = {
    p: 'present',
    e: 'excused',
    u: 'absent',
    l: 'late',
};
/** Click cycles: empty → P → E → U → empty (L via keyboard). */
const NEXT: Record<string, Status | null> = {
    '': 'present',
    present: 'excused',
    excused: 'absent',
    absent: null,
    late: 'present',
};

const cellTone: Record<Status, string> = {
    present: 'text-emerald-600 dark:text-emerald-400',
    excused:
        'bg-amber-200/80 text-amber-900 dark:bg-amber-500/30 dark:text-amber-200',
    absent: 'bg-rose-200/80 text-rose-700 dark:bg-rose-500/30 dark:text-rose-200',
    late: 'bg-sky-100 text-sky-700 dark:bg-sky-500/25 dark:text-sky-200',
};

/** Solid-filled versions for the mobile P/E/U/L chip buttons. */
const chipActive: Record<Status, string> = {
    present: 'border-emerald-600 bg-emerald-600 text-white dark:bg-emerald-500 dark:border-emerald-500',
    excused: 'border-amber-500 bg-amber-500 text-white dark:bg-amber-500 dark:border-amber-500',
    absent: 'border-rose-600 bg-rose-600 text-white dark:bg-rose-500 dark:border-rose-500',
    late: 'border-sky-600 bg-sky-600 text-white dark:bg-sky-500 dark:border-sky-500',
};

const MONTHS = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
];

/** "2026-08-20" → "20-Aug-26" (like the paper register). */
function sheetDate(iso: string) {
    const [y, m, d] = iso.split('-');

    return `${Number(d)}-${MONTHS[Number(m) - 1]}-${y.slice(2)}`;
}

function shortDate(iso: string) {
    const [, m, d] = iso.split('-');

    return `${d}/${m}`;
}

export default function AttendanceSheet({
    classes,
    classId,
    courses,
    courseId,
    base,
    canEdit,
    term,
    sessions,
    students,
    changes,
    header,
    today,
}: Props) {
    // marks[enrollment_id]["date#session"] = status
    const initial = useMemo(
        () =>
            Object.fromEntries(
                students.map((s) => [s.enrollment_id, { ...s.marks }]),
            ) as Record<number, Record<string, Status>>,
        [students],
    );
    const [marks, setMarks] = useState(initial);
    const [loadedFor, setLoadedFor] = useState(students);
    const [pending, setPending] = useState(0);
    const [applying, setApplying] = useState(false);
    const [changesOpen, setChangesOpen] = useState(false);
    const [preset, setPreset] = useState<{
        type: 'holiday' | 'makeup';
        date: string;
    } | null>(null);
    const [mobileSessionKey, setMobileSessionKey] = useState('');
    const [mobileSearch, setMobileSearch] = useState('');
    const openChanges = (
        p: { type: 'holiday' | 'makeup'; date: string } | null = null,
    ) => {
        setPreset(p);
        setChangesOpen(true);
    };
    const scrollRef = useRef<HTMLDivElement>(null);

    if (loadedFor !== students) {
        setLoadedFor(students);
        setMarks(initial);
    }

    // Group sessions into weeks for the two-row header.
    const weeks = useMemo(() => {
        const map = new Map<number, Session[]>();
        sessions.forEach((s) =>
            map.set(s.week, [...(map.get(s.week) ?? []), s]),
        );

        return [...map.entries()];
    }, [sessions]);

    // Consecutive sessions on the same date (S1 + S2) share one date header.
    const dateGroups = useMemo(() => {
        const groups: {
            date: string;
            day: number;
            week: number;
            count: number;
            holiday: boolean;
            makeup: boolean;
            note: string | null;
        }[] = [];
        sessions.forEach((s) => {
            const last = groups.at(-1);
            if (last && last.date === s.date) last.count++;
            else
                groups.push({
                    date: s.date,
                    day: s.day,
                    week: s.week,
                    count: 1,
                    holiday: s.holiday,
                    makeup: s.makeup,
                    note: s.note,
                });
        });

        return groups;
    }, [sessions]);

    // A session counts as held once anyone has a mark on that date.
    const heldDates = useMemo(
        () =>
            new Set(
                sessions
                    .filter(
                        (s) =>
                            !s.holiday &&
                            Object.values(marks).some((m) => m[s.key]),
                    )
                    .map((s) => s.key),
            ),
        [sessions, marks],
    );

    const totalsFor = (enrollmentId: number) => {
        const m = marks[enrollmentId] ?? {};
        const vals = sessions
            .filter((s) => !s.holiday)
            .map((s) => m[s.key])
            .filter(Boolean) as Status[];
        const P = vals.filter((v) => v === 'present' || v === 'late').length;
        const E = vals.filter((v) => v === 'excused').length;
        const U = vals.filter((v) => v === 'absent').length;
        const score = heldDates.size
            ? Math.round((1000 * (P + E)) / heldDates.size) / 100
            : 0;

        return { P, E, U, score };
    };

    const go = (params: Record<string, string | number | null | undefined>) =>
        router.get(
            `${base}/attendance`,
            { class_id: classId, course_id: courseId, ...params },
            { preserveScroll: true },
        );

    /** Save cells for one session (optimistic, reverts on error). */
    const save = async (
        session: Session,
        changes: { enrollment_id: number; status: Status | null }[],
    ) => {
        if (!classId || changes.length === 0) return;
        const key = session.key;

        const before = Object.fromEntries(
            changes.map((c) => [
                c.enrollment_id,
                marks[c.enrollment_id]?.[key] ?? null,
            ]),
        );
        const apply = (values: Record<number, Status | null>) =>
            setMarks((prev) => {
                const next = { ...prev };
                for (const [id, status] of Object.entries(values)) {
                    const row = { ...(next[Number(id)] ?? {}) };
                    if (status) row[key] = status;
                    else delete row[key];
                    next[Number(id)] = row;
                }

                return next;
            });

        apply(
            Object.fromEntries(changes.map((c) => [c.enrollment_id, c.status])),
        );
        setPending((n) => n + 1);

        try {
            await postJson(`${base}/classes/${classId}/attendance`, {
                date: session.date,
                records: changes.map((c) => ({
                    ...c,
                    session: session.session,
                })),
            });
        } catch (e) {
            apply(before);
            toast.error(
                e instanceof Error ? e.message : 'Could not save attendance.',
            );
        } finally {
            setPending((n) => n - 1);
        }
    };

    const setCell = (
        enrollmentId: number,
        session: Session,
        status: Status | null,
    ) => {
        if ((marks[enrollmentId]?.[session.key] ?? null) === status) return;
        void save(session, [{ enrollment_id: enrollmentId, status }]);
    };

    /** Header click: fill every empty cell of that session with P. */
    const fillColumn = (s: Session) => {
        if (!canEdit || s.future || s.holiday) return;
        const empties = students.filter(
            (st) => !marks[st.enrollment_id]?.[s.key],
        );
        if (empties.length === 0) {
            toast.info('Everyone already has a mark for this session.');

            return;
        }
        void save(
            s,
            empties.map((st) => ({
                enrollment_id: st.enrollment_id,
                status: 'present' as Status,
            })),
        );
    };

    const focusCell = (row: number, col: number) =>
        document
            .querySelector<HTMLButtonElement>(`[data-cell="${row}-${col}"]`)
            ?.focus();

    const onCellKey = (
        e: KeyboardEvent<HTMLButtonElement>,
        row: number,
        col: number,
        st: StudentRow,
        s: Session,
    ) => {
        const key = e.key.toLowerCase();
        if (FROM_KEY[key]) {
            e.preventDefault();
            setCell(st.enrollment_id, s, FROM_KEY[key]);
            focusCell(row + 1, col);
        } else if (key === 'delete' || key === 'backspace') {
            e.preventDefault();
            setCell(st.enrollment_id, s, null);
        } else if (key === 'arrowdown' || key === 'enter') {
            e.preventDefault();
            focusCell(row + 1, col);
        } else if (key === 'arrowup') {
            e.preventDefault();
            focusCell(row - 1, col);
        } else if (key === 'arrowright') {
            e.preventDefault();
            focusCell(row, col + 1);
        } else if (key === 'arrowleft') {
            e.preventDefault();
            focusCell(row, col - 1);
        }
    };

    // Scroll so the current week is visible.
    useEffect(() => {
        const el = scrollRef.current?.querySelector<HTMLElement>(
            '[data-current-week="true"]',
        );
        if (el && scrollRef.current) {
            scrollRef.current.scrollLeft = Math.max(0, el.offsetLeft - 420);
        }
    }, [classId, courseId]);

    // Mobile view: default to today's session (or the most recent past one).
    useEffect(() => {
        if (sessions.length === 0) return;
        const fallback =
            sessions.find((s) => s.date === today) ??
            [...sessions].reverse().find((s) => s.date <= today) ??
            sessions[0];
        setMobileSessionKey((prev) =>
            sessions.some((s) => s.key === prev) ? prev : fallback.key,
        );
    }, [sessions, today]);
    const mobileSession =
        sessions.find((s) => s.key === mobileSessionKey) ?? null;
    const mobileStudents = useMemo(() => {
        const q = mobileSearch.trim().toLowerCase();
        if (!q) return students;

        return students.filter(
            (s) =>
                s.name.toLowerCase().includes(q) ||
                s.student_code.toLowerCase().includes(q),
        );
    }, [students, mobileSearch]);

    // Warn before leaving while saving.
    useEffect(() => {
        if (pending === 0) return;
        const handler = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener('beforeunload', handler);

        return () => window.removeEventListener('beforeunload', handler);
    }, [pending]);

    const applyScores = () => {
        if (!classId || !courseId) return;
        router.post(
            `${base}/classes/${classId}/attendance/apply-scores`,
            { course_id: courseId },
            {
                preserveScroll: true,
                onStart: () => setApplying(true),
                onFinish: () => setApplying(false),
            },
        );
    };

    const currentWeek =
        sessions.find((s) => s.date >= today)?.week ?? sessions.at(-1)?.week;
    const formatLong = (iso: string) =>
        new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        });

    // Sticky column widths
    const stickyNo = 'sticky left-0 w-10 min-w-10';
    const stickyName = 'sticky left-10 w-52 max-w-52 min-w-52';
    const stickySex = 'sticky left-[15.5rem] w-10 min-w-10';
    const stickyId =
        'sticky left-[18rem] w-24 min-w-24 border-r-2 border-r-border';

    return (
        <>
            <Head title="Attendance" />
            <div className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    icon={CalendarCheck}
                    title="Attendance sheet"
                    description={
                        term
                            ? `Week 1 starts ${formatLong(term.start)} · ${term.weeks} weeks · ${heldDates.size} session${heldDates.size === 1 ? '' : 's'} held`
                            : 'Choose a class and course.'
                    }
                    actions={
                        <>
                            <span
                                className={cn(
                                    'inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-sm',
                                    pending > 0
                                        ? 'text-muted-foreground'
                                        : 'text-emerald-700 dark:text-emerald-400',
                                )}
                            >
                                {pending > 0 ? (
                                    <>
                                        <Loader2 className="size-4 animate-spin" />{' '}
                                        Saving…
                                    </>
                                ) : (
                                    <>
                                        <CloudUpload className="size-4" />{' '}
                                        Auto-saved
                                    </>
                                )}
                            </span>
                            <Button
                                variant="outline"
                                onClick={() => openChanges()}
                                disabled={!canEdit}
                            >
                                <CalendarCog className="size-4" /> Holidays
                                &amp; make-up
                            </Button>
                            <Button
                                variant="secondary"
                                onClick={applyScores}
                                disabled={
                                    !canEdit ||
                                    applying ||
                                    students.length === 0
                                }
                            >
                                <GraduationCap className="size-4" /> Copy scores
                                to gradebook
                            </Button>
                        </>
                    }
                />

                <Card className="min-w-0 gap-0 py-0">
                    <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">
                        <NativeSelect
                            className="lg:max-w-xs"
                            value={classId ?? ''}
                            onChange={(e) =>
                                go({
                                    class_id: e.target.value,
                                    course_id: null,
                                })
                            }
                        >
                            {classes.length === 0 && (
                                <option value="">No classes</option>
                            )}
                            {classes.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.label}
                                </option>
                            ))}
                        </NativeSelect>
                        <NativeSelect
                            className="lg:max-w-sm"
                            value={courseId ?? ''}
                            onChange={(e) => go({ course_id: e.target.value })}
                        >
                            {courses.length === 0 && (
                                <option value="">
                                    No courses in timetable
                                </option>
                            )}
                            {courses.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.label}
                                </option>
                            ))}
                        </NativeSelect>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs lg:ml-auto">
                            {(
                                [
                                    'present',
                                    'excused',
                                    'absent',
                                    'late',
                                ] as Status[]
                            ).map((s) => (
                                <span
                                    key={s}
                                    className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5"
                                >
                                    <b
                                        className={cn(
                                            'inline-flex size-5 items-center justify-center rounded',
                                            cellTone[s],
                                        )}
                                    >
                                        {CODE[s]}
                                    </b>
                                    {s === 'present'
                                        ? 'Present'
                                        : s === 'excused'
                                          ? 'Excused'
                                          : s === 'absent'
                                            ? 'Unexcused'
                                            : 'Late'}
                                </span>
                            ))}
                        </div>
                    </div>

                    {term && !term.start_is_set && (
                        <p className="flex items-center gap-2 border-b bg-amber-500/10 px-4 py-2 text-xs text-amber-800 dark:text-amber-300">
                            <Info className="size-4" /> This class has no start
                            date yet, so Week 1 is the week it was created. Set
                            it in Classes → Edit.
                        </p>
                    )}
                    {canEdit && students.length > 0 && (
                        <p className="hidden border-b bg-primary/5 px-4 py-2 text-xs text-muted-foreground sm:block">
                            Each lesson has <b>S1</b> / <b>S2</b> (before /
                            after the break). Click a cell to cycle{' '}
                            <b>P → E → U → empty</b>, or select it and type{' '}
                            <b>P</b>, <b>E</b>, <b>U</b>, <b>L</b> (Delete
                            clears, arrow keys move). Click <b>S1</b> or{' '}
                            <b>S2</b> in the header to mark everyone still empty
                            as <b>P</b>. Click a <b>date</b> to mark a holiday
                            or add a make-up class. Every change saves
                            instantly.
                        </p>
                    )}
                    {canEdit && students.length > 0 && (
                        <p className="border-b bg-primary/5 px-4 py-2 text-xs text-muted-foreground sm:hidden">
                            Pick a session below, then tap a student to cycle{' '}
                            <b>P → E → U → empty</b>. Changes save instantly.
                        </p>
                    )}

                    {header && <AttendanceSheetHeader header={header} />}

                    {students.length === 0 || sessions.length === 0 ? (
                        <p className="py-16 text-center text-sm text-muted-foreground">
                            {sessions.length === 0
                                ? 'This course has no lessons in the timetable.'
                                : 'No students enrolled in this class.'}
                        </p>
                    ) : (
                        <>
                            {/* Mobile: pick one session, tap through students */}
                            <div className="sm:hidden">
                                <div className="flex flex-col gap-2 border-b bg-muted/40 p-3">
                                    <NativeSelect
                                        value={mobileSessionKey}
                                        onChange={(e) =>
                                            setMobileSessionKey(
                                                e.target.value,
                                            )
                                        }
                                        className="font-medium"
                                    >
                                        {sessions.map((s) => (
                                            <option key={s.key} value={s.key}>
                                                Week {s.week} ·{' '}
                                                {sheetDate(s.date)} · S
                                                {s.session}
                                                {s.holiday
                                                    ? ' · Holiday'
                                                    : s.makeup
                                                      ? ' · Make-up'
                                                      : s.future
                                                        ? ' · Upcoming'
                                                        : ''}
                                            </option>
                                        ))}
                                    </NativeSelect>
                                    <div className="relative">
                                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                        <Input
                                            value={mobileSearch}
                                            onChange={(e) =>
                                                setMobileSearch(
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Search name or ID…"
                                            className="pl-9"
                                        />
                                        {mobileSearch && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setMobileSearch('')
                                                }
                                                aria-label="Clear search"
                                                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                                            >
                                                <X className="size-4" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                                {mobileSession?.holiday && (
                                    <p className="flex items-center gap-2 border-b bg-amber-500/10 px-4 py-2 text-xs text-amber-800 dark:text-amber-300">
                                        <Info className="size-4" /> This
                                        session is marked as a holiday.
                                    </p>
                                )}
                                {mobileSession?.future && (
                                    <p className="flex items-center gap-2 border-b bg-muted px-4 py-2 text-xs text-muted-foreground">
                                        <Info className="size-4" /> This
                                        session hasn't happened yet.
                                    </p>
                                )}
                                {mobileStudents.length === 0 && (
                                    <p className="py-10 text-center text-sm text-muted-foreground">
                                        No student matches “{mobileSearch}”.
                                    </p>
                                )}
                                <ul className="divide-y">
                                    {mobileStudents.map((st, i) => {
                                        if (!mobileSession) return null;
                                        const status =
                                            marks[st.enrollment_id]?.[
                                                mobileSession.key
                                            ];
                                        const t = totalsFor(
                                            st.enrollment_id,
                                        );
                                        const disabled =
                                            !canEdit ||
                                            mobileSession.future ||
                                            mobileSession.holiday;
                                        const tone =
                                            avatarTone[
                                                i % avatarTone.length
                                            ];

                                        return (
                                            <li
                                                key={st.enrollment_id}
                                                className="flex items-center gap-3 px-4 py-3"
                                            >
                                                <div
                                                    className={cn(
                                                        'flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                                                        tone,
                                                    )}
                                                >
                                                    {initials(st.name)}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-semibold uppercase">
                                                        {st.name}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {st.student_code} · P
                                                        {t.P} E{t.E} U{t.U} ·{' '}
                                                        {t.score.toFixed(2)}
                                                    </p>
                                                </div>
                                                <div className="flex shrink-0 items-center gap-1">
                                                    {(
                                                        [
                                                            'present',
                                                            'excused',
                                                            'absent',
                                                            'late',
                                                        ] as Status[]
                                                    ).map((opt) => {
                                                        const active =
                                                            status === opt;

                                                        return (
                                                            <button
                                                                key={opt}
                                                                type="button"
                                                                disabled={
                                                                    disabled
                                                                }
                                                                onClick={() =>
                                                                    setCell(
                                                                        st.enrollment_id,
                                                                        mobileSession,
                                                                        active
                                                                            ? null
                                                                            : opt,
                                                                    )
                                                                }
                                                                aria-pressed={
                                                                    active
                                                                }
                                                                aria-label={`${st.name}: mark ${opt}`}
                                                                className={cn(
                                                                    'flex size-8 items-center justify-center rounded-md border text-xs font-bold transition-colors',
                                                                    disabled &&
                                                                        'cursor-default opacity-50',
                                                                    active
                                                                        ? chipActive[
                                                                              opt
                                                                          ]
                                                                        : 'bg-card text-muted-foreground active:bg-accent',
                                                                )}
                                                            >
                                                                {CODE[opt]}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>

                            {/* Desktop / tablet: full weekly spreadsheet */}
                            <div
                                ref={scrollRef}
                                className="relative hidden max-h-[70vh] overflow-auto sm:block"
                            >
                            <table className="w-max border-separate border-spacing-0 text-xs">
                                <thead className="sticky top-0 z-20">
                                    {/* Row 1: slanted lesson dates (click = holiday / make-up) */}
                                    <tr className="bg-card">
                                        <th
                                            rowSpan={3}
                                            className={cn(
                                                stickyNo,
                                                'z-30 border-b bg-muted px-2 pb-2 text-center align-bottom',
                                            )}
                                        >
                                            Nº
                                        </th>
                                        <th
                                            rowSpan={3}
                                            className={cn(
                                                stickyName,
                                                'z-30 border-b bg-muted px-2 pb-2 text-left align-bottom',
                                            )}
                                        >
                                            Name
                                        </th>
                                        <th
                                            rowSpan={3}
                                            className={cn(
                                                stickySex,
                                                'z-30 border-b bg-muted pb-2 text-center align-bottom',
                                            )}
                                        >
                                            Sex
                                        </th>
                                        <th
                                            rowSpan={3}
                                            className={cn(
                                                stickyId,
                                                'z-30 border-b bg-muted px-2 pb-2 text-left align-bottom',
                                            )}
                                        >
                                            ID
                                        </th>
                                        {dateGroups.map((g, i) => {
                                            const isToday = g.date === today;
                                            const firstOfWeek =
                                                i === 0 ||
                                                dateGroups[i - 1].week !==
                                                    g.week;

                                            return (
                                                <th
                                                    key={g.date}
                                                    colSpan={g.count}
                                                    className={cn(
                                                        'h-[74px] border-b p-0 align-bottom',
                                                        firstOfWeek
                                                            ? 'border-l'
                                                            : 'border-l border-l-border/60',
                                                        isToday &&
                                                            'bg-primary/10',
                                                        g.holiday &&
                                                            'bg-amber-100 dark:bg-amber-500/15',
                                                        g.makeup &&
                                                            'bg-violet-100 dark:bg-violet-500/15',
                                                    )}
                                                >
                                                    <button
                                                        type="button"
                                                        disabled={!canEdit}
                                                        onClick={() =>
                                                            openChanges(
                                                                g.holiday ||
                                                                    g.makeup
                                                                    ? null
                                                                    : {
                                                                          type: 'holiday',
                                                                          date: g.date,
                                                                      },
                                                            )
                                                        }
                                                        title={`${formatLong(g.date)}${g.holiday ? ' · Holiday' : g.makeup ? ' · Make-up class' : ''}${g.note ? ` — ${g.note}` : ''}${canEdit ? '\nClick to mark a holiday or add a make-up class' : ''}`}
                                                        className="relative flex h-[74px] w-full items-center justify-center pb-3 transition-colors enabled:hover:bg-primary/10 disabled:cursor-default"
                                                    >
                                                        <span
                                                            className={cn(
                                                                'block origin-center -rotate-45 font-serif text-[11px] font-bold whitespace-nowrap',
                                                                g.holiday
                                                                    ? 'text-amber-700 line-through dark:text-amber-300'
                                                                    : g.makeup
                                                                      ? 'text-violet-700 dark:text-violet-300'
                                                                      : 'text-[#2b2a8a] dark:text-indigo-300',
                                                                g.date >
                                                                    today &&
                                                                    !g.makeup &&
                                                                    'opacity-50',
                                                                isToday &&
                                                                    'text-primary underline',
                                                                (g.holiday ||
                                                                    g.makeup) &&
                                                                    'mt-4',
                                                            )}
                                                        >
                                                            {sheetDate(g.date)}
                                                        </span>
                                                        {(g.holiday ||
                                                            g.makeup) && (
                                                            <span
                                                                className={cn(
                                                                    'absolute top-1 left-1/2 -translate-x-1/2 rounded px-1 text-[8px] leading-tight font-bold whitespace-nowrap uppercase',
                                                                    g.holiday
                                                                        ? 'bg-amber-500 text-white'
                                                                        : 'bg-violet-600 text-white',
                                                                )}
                                                            >
                                                                {g.holiday
                                                                    ? 'Holiday'
                                                                    : 'Make-up'}
                                                            </span>
                                                        )}
                                                    </button>
                                                </th>
                                            );
                                        })}
                                        <th
                                            rowSpan={2}
                                            className="w-10 border-b border-l-2 bg-card p-0 align-middle"
                                        >
                                            <span className="mx-auto block rotate-180 font-serif text-xs font-bold text-emerald-700 [writing-mode:vertical-rl] dark:text-emerald-400">
                                                Present
                                            </span>
                                        </th>
                                        <th
                                            rowSpan={2}
                                            className="w-10 border-b border-l bg-card p-0 align-middle"
                                        >
                                            <span className="mx-auto block rotate-180 font-serif text-xs font-bold text-[#2b2a8a] [writing-mode:vertical-rl] dark:text-indigo-300">
                                                Excuse Absent
                                            </span>
                                        </th>
                                        <th
                                            rowSpan={2}
                                            className="w-10 border-b border-l bg-card p-0 align-middle"
                                        >
                                            <span className="mx-auto block rotate-180 font-serif text-xs font-bold text-red-600 [writing-mode:vertical-rl] dark:text-red-400">
                                                Unexcuse Absent
                                            </span>
                                        </th>
                                        <th
                                            rowSpan={2}
                                            className="w-14 border-b border-l bg-card p-0 align-middle"
                                        >
                                            <span className="mx-auto block rotate-180 font-serif text-xs font-bold [writing-mode:vertical-rl]">
                                                Total Score
                                            </span>
                                        </th>
                                    </tr>
                                    {/* Row 2: Week N */}
                                    <tr className="bg-muted">
                                        {weeks.map(([week, list]) => (
                                            <th
                                                key={week}
                                                colSpan={list.length}
                                                data-current-week={
                                                    week === currentWeek
                                                }
                                                className={cn(
                                                    'border-b border-l px-1 py-1.5 text-center font-serif font-bold whitespace-nowrap',
                                                    week === currentWeek
                                                        ? 'bg-primary text-primary-foreground'
                                                        : 'text-[#2b2a8a] dark:text-indigo-300',
                                                )}
                                            >
                                                Week {week}
                                            </th>
                                        ))}
                                    </tr>
                                    {/* Row 3: S1 / S2 (click = fill empty cells with P) + totals codes */}
                                    <tr className="bg-muted">
                                        {sessions.map((s, i) => {
                                            const firstOfWeek =
                                                i === 0 ||
                                                sessions[i - 1].week !== s.week;
                                            const firstOfDate =
                                                i === 0 ||
                                                sessions[i - 1].date !== s.date;

                                            return (
                                                <th
                                                    key={s.key}
                                                    className={cn(
                                                        'border-b p-0 text-center font-semibold',
                                                        firstOfWeek
                                                            ? 'border-l'
                                                            : firstOfDate
                                                              ? 'border-l border-l-border/60'
                                                              : 'border-l border-dashed border-l-border/60',
                                                        s.date === today &&
                                                            'bg-primary/15',
                                                    )}
                                                >
                                                    <button
                                                        type="button"
                                                        disabled={
                                                            !canEdit ||
                                                            s.future ||
                                                            s.holiday
                                                        }
                                                        onClick={() =>
                                                            fillColumn(s)
                                                        }
                                                        title={
                                                            s.holiday
                                                                ? 'Holiday'
                                                                : s.future
                                                                  ? 'Future session'
                                                                  : `${formatLong(s.date)} · Session ${s.session}${s.session === 2 ? ' (after break)' : ''} — click to mark empty cells as P`
                                                        }
                                                        className={cn(
                                                            'w-11 py-0.5 text-[10px] text-muted-foreground transition-colors enabled:hover:bg-primary/10 disabled:cursor-default',
                                                            s.future &&
                                                                'opacity-40',
                                                        )}
                                                    >
                                                        S{s.session}
                                                    </button>
                                                </th>
                                            );
                                        })}
                                        <th className="border-b border-l-2 font-serif font-bold text-emerald-700 dark:text-emerald-400">
                                            P
                                        </th>
                                        <th className="border-b border-l font-serif font-bold text-[#2b2a8a] dark:text-indigo-300">
                                            E
                                        </th>
                                        <th className="border-b border-l font-serif font-bold text-red-600 dark:text-red-400">
                                            U
                                        </th>
                                        <th className="border-b border-l px-1 font-serif font-bold">
                                            10.00
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {students.map((st, row) => {
                                        const t = totalsFor(st.enrollment_id);
                                        const zebra =
                                            row % 2 === 1
                                                ? 'bg-muted' // opaque: frozen columns hide scrolled cells
                                                : 'bg-card';

                                        return (
                                            <tr
                                                key={st.enrollment_id}
                                                className="group"
                                            >
                                                <td
                                                    className={cn(
                                                        stickyNo,
                                                        zebra,
                                                        'z-10 border-b px-2 text-center text-muted-foreground group-hover:bg-accent',
                                                    )}
                                                >
                                                    {st.no}
                                                </td>
                                                <td
                                                    className={cn(
                                                        stickyName,
                                                        zebra,
                                                        'z-10 truncate border-b px-2 py-1.5 font-semibold uppercase group-hover:bg-accent',
                                                    )}
                                                    title={st.name}
                                                >
                                                    {st.name}
                                                </td>
                                                <td
                                                    className={cn(
                                                        stickySex,
                                                        zebra,
                                                        'z-10 border-b text-center group-hover:bg-accent',
                                                    )}
                                                >
                                                    {st.gender === 'female'
                                                        ? 'F'
                                                        : st.gender === 'male'
                                                          ? 'M'
                                                          : '—'}
                                                </td>
                                                <td
                                                    className={cn(
                                                        stickyId,
                                                        zebra,
                                                        'z-10 border-b px-2 font-mono tabular-nums group-hover:bg-accent',
                                                    )}
                                                >
                                                    {st.student_code}
                                                </td>
                                                {sessions.map((s, col) => {
                                                    const status =
                                                        marks[
                                                            st.enrollment_id
                                                        ]?.[s.key];
                                                    const firstOfWeek =
                                                        col === 0 ||
                                                        sessions[col - 1]
                                                            .week !== s.week;
                                                    const disabled =
                                                        !canEdit ||
                                                        s.future ||
                                                        s.holiday;

                                                    return (
                                                        <td
                                                            key={s.key}
                                                            className={cn(
                                                                'border-b p-0 text-center',
                                                                firstOfWeek
                                                                    ? 'border-l'
                                                                    : s.session ===
                                                                        1
                                                                      ? 'border-l border-l-border/60'
                                                                      : 'border-l border-dashed border-l-border/60',
                                                                s.date ===
                                                                    today &&
                                                                    'bg-primary/5',
                                                                s.future &&
                                                                    'bg-muted/60',
                                                                s.holiday &&
                                                                    'bg-[repeating-linear-gradient(135deg,var(--color-amber-100)_0_4px,transparent_4px_8px)] dark:bg-[repeating-linear-gradient(135deg,rgb(245_158_11/0.15)_0_4px,transparent_4px_8px)]',
                                                                s.makeup &&
                                                                    'bg-violet-50/60 dark:bg-violet-500/5',
                                                            )}
                                                        >
                                                            <button
                                                                type="button"
                                                                data-cell={`${row}-${col}`}
                                                                disabled={
                                                                    disabled
                                                                }
                                                                onClick={() =>
                                                                    setCell(
                                                                        st.enrollment_id,
                                                                        s,
                                                                        NEXT[
                                                                            status ??
                                                                                ''
                                                                        ],
                                                                    )
                                                                }
                                                                onKeyDown={(
                                                                    e,
                                                                ) =>
                                                                    onCellKey(
                                                                        e,
                                                                        row,
                                                                        col,
                                                                        st,
                                                                        s,
                                                                    )
                                                                }
                                                                aria-label={`${st.name} ${s.date} session ${s.session}: ${status ?? 'empty'}`}
                                                                className={cn(
                                                                    'flex h-8 w-11 items-center justify-center font-bold transition-colors outline-none select-none',
                                                                    'focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset',
                                                                    !disabled &&
                                                                        'hover:bg-primary/10',
                                                                    disabled &&
                                                                        'cursor-default',
                                                                    status &&
                                                                        cellTone[
                                                                            status
                                                                        ],
                                                                )}
                                                            >
                                                                {status
                                                                    ? CODE[
                                                                          status
                                                                      ]
                                                                    : ''}
                                                            </button>
                                                        </td>
                                                    );
                                                })}
                                                <td className="border-b border-l-2 px-2 text-center font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
                                                    {t.P}
                                                </td>
                                                <td className="border-b border-l px-2 text-center font-bold tabular-nums">
                                                    {t.E}
                                                </td>
                                                <td
                                                    className={cn(
                                                        'border-b border-l px-2 text-center font-bold tabular-nums',
                                                        t.U > 0 &&
                                                            'text-rose-600',
                                                    )}
                                                >
                                                    {t.U}
                                                </td>
                                                <td
                                                    className={cn(
                                                        'border-b border-l px-2 text-center font-bold tabular-nums',
                                                        t.score < 5
                                                            ? 'text-rose-600'
                                                            : t.score < 8
                                                              ? 'text-amber-600'
                                                              : '',
                                                    )}
                                                >
                                                    {t.score.toFixed(2)}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                            </div>
                        </>
                    )}
                </Card>
            </div>

            {classId && courseId && (
                <LessonChangesDialog
                    open={changesOpen}
                    onOpenChange={setChangesOpen}
                    base={base}
                    classId={classId}
                    courseId={courseId}
                    courseLabel={
                        courses.find((c) => c.id === courseId)?.label ?? ''
                    }
                    changes={changes}
                    preset={preset}
                />
            )}
        </>
    );
}

AttendanceSheet.layout = {
    breadcrumbs: [{ title: 'Attendance', href: '/admin/attendance' }],
};
