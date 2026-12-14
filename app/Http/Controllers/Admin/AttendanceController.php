<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Attendance;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Grade;
use App\Models\LessonChange;
use App\Models\SchoolClass;
use App\Support\Activity;
use App\Support\ScopesClassesToTeacher;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Attendance sheet (like the Excel register): one row per student, one cell per
 * session (Session 1 / Session 2 around the break) of each lesson of the
 * selected course, grouped Week 1 … Week N.
 *
 *   P = present, E = excused (permission), U = unexcused absence, L = late
 *   Score /10 = 10 × (P + L + E) ÷ sessions held
 *
 * Shared by admins (/admin/attendance) and teachers (/teacher/attendance).
 */
class AttendanceController extends Controller
{
    use ScopesClassesToTeacher;

    public function index(Request $request): Response
    {
        $classes = $this->classQuery($request)
            ->orderByDesc('academic_year')->orderBy('name')
            ->get(['id', 'name', 'semester', 'academic_year'])
            ->map(fn (SchoolClass $c) => ['id' => $c->id, 'label' => "{$c->name} · {$c->semester} {$c->academic_year}"]);

        $classId = $request->integer('class_id') ?: ($classes->first()['id'] ?? null);
        $selected = $classId ? $this->classQuery($request)->find($classId) : null;

        $courses = collect();
        $courseId = null;
        $sessions = [];
        $students = collect();
        $canEdit = false;
        $changes = collect();
        $header = null;

        if ($selected) {
            // Admins see every course of the class; teachers only theirs.
            $allowed = $this->allowedCourseIds($request, $selected);
            $courses = Course::whereIn('id', $allowed)->orderBy('code')->get(['id', 'code', 'name'])
                ->map(fn (Course $c) => ['id' => $c->id, 'label' => "{$c->code} — {$c->name}"]);

            $courseId = in_array($request->integer('course_id'), $allowed, true)
                ? $request->integer('course_id')
                : ($courses->first()['id'] ?? null);
            $canEdit = $courseId !== null;

            if ($courseId) {
                [$sessions, $students] = $this->sheet($selected, $courseId);
                $header = $this->header($selected, $courseId, $sessions);
                $changes = $selected->lessonChanges()
                    ->where('course_id', $courseId)
                    ->with('creator:id,name')
                    ->orderBy('date')
                    ->get()
                    ->map(fn (LessonChange $c) => [
                        'id' => $c->id,
                        'type' => $c->type,
                        'date' => $c->date->toDateString(),
                        'sessions' => $c->sessions,
                        'start_time' => $c->start_time,
                        'end_time' => $c->end_time,
                        'note' => $c->note,
                        'by' => $c->creator?->name,
                    ]);
            }
        }

        return Inertia::render('admin/attendance/index', [
            'classes' => $classes,
            'classId' => $selected?->id,
            'courses' => $courses,
            'courseId' => $courseId,
            'base' => $this->basePath($request),
            'canEdit' => $canEdit,
            'term' => $selected ? [
                'start' => $selected->termStart()->toDateString(),
                'weeks' => $selected->weeks ?: 15,
                'start_is_set' => $selected->start_date !== null,
            ] : null,
            'sessions' => $sessions,
            'students' => $students,
            'changes' => $changes,
            'header' => $header,
            'today' => now()->toDateString(),
        ]);
    }

    /**
     * @return array{0: array<int, array<string, mixed>>, 1: Collection<int, array<string, mixed>>}
     */
    private function sheet(SchoolClass $class, int $courseId): array
    {
        $sessions = $class->sessionDates($courseId);
        // Holiday sessions are shown but never marked or counted.
        $keys = array_column(array_filter($sessions, fn ($s) => ! $s['holiday']), 'key');
        $dates = array_values(array_unique(array_column($sessions, 'date')));
        $today = now()->toDateString();

        $enrollments = $class->enrollments()
            ->whereIn('status', ['enrolled', 'completed'])
            ->with('student.user:id,name')
            ->get()
            ->sortBy(fn (Enrollment $e) => mb_strtoupper($e->student->user->name))
            ->values();

        // marks[enrollment_id]["2026-11-02#1"] = status
        $records = Attendance::query()
            ->whereIn('enrollment_id', $enrollments->pluck('id'))
            ->when($dates, fn ($q) => $q->whereBetween('date', [min($dates), max($dates).' 23:59:59']))
            ->get(['id', 'enrollment_id', 'date', 'session', 'status'])
            ->groupBy('enrollment_id')
            ->map(fn ($rows) => $rows->mapWithKeys(fn ($r) => [$r->date->format('Y-m-d').'#'.($r->session ?: 1) => $r->status]));

        // A session counts as "held" once attendance was taken for anyone.
        $held = collect($keys)->filter(fn ($k) => $records->contains(fn ($byKey) => isset($byKey[$k])))->values();
        $heldCount = $held->count();

        $sessions = array_map(fn ($s) => $s + [
            'held' => $held->contains($s['key']),
            'future' => $s['date'] > $today,
        ], $sessions);

        $students = $enrollments->map(function (Enrollment $e, int $i) use ($records, $keys, $heldCount) {
            $marks = collect($keys)->mapWithKeys(fn ($k) => [$k => $records[$e->id][$k] ?? null])->filter();
            $p = $marks->filter(fn ($s) => $s === 'present')->count();
            $l = $marks->filter(fn ($s) => $s === 'late')->count();
            $ex = $marks->filter(fn ($s) => $s === 'excused')->count();
            $u = $marks->filter(fn ($s) => $s === 'absent')->count();

            return [
                'no' => $i + 1,
                'enrollment_id' => $e->id,
                'student_code' => $e->student->student_code,
                'name' => $e->student->user->name,
                'gender' => $e->student->gender,
                'marks' => (object) $marks->all(),
                'totals' => ['P' => $p + $l, 'E' => $ex, 'U' => $u],
                'score' => self::score($p + $l, $ex, $heldCount),
            ];
        });

        return [$sessions, $students];
    }

    /**
     * Details printed at the top of the sheet (like the paper register).
     *
     * @param  array<int, array<string, mixed>>  $sessions
     * @return array<string, mixed>
     */
    private function header(SchoolClass $class, int $courseId, array $sessions): array
    {
        $slots = $class->schedules()->where('course_id', $courseId)->with('teacher:id,name')->get();
        $first = $slots->first();
        $start = $class->termStart();
        $weeks = max(1, (int) ($class->weeks ?: 15));
        $end = $start->copy()->addWeeks($weeks - 1)->addDays(max(4, (int) ($slots->max('day_of_week') ?? 5) - 1));
        $makeups = collect($sessions)->where('makeup', true)->pluck('date')->unique()->sort()->values();

        $time = $first?->start_time ? trim($first->start_time.' - '.($first->end_time ?? '')) : null;
        $hour = $first?->start_time ? (int) substr($first->start_time, 0, 2) : null;
        $shift = $class->shift ?? match (true) {
            $hour === null => null,
            $hour < 12 => 'Morning',
            $hour < 17 => 'Afternoon',
            default => 'Evening',
        };

        return [
            'faculty' => $class->faculty,
            'major' => $class->major,
            'lecturer' => $slots->pluck('teacher.name')->filter()->unique()->join(', ') ?: null,
            'subject' => Course::whereKey($courseId)->value('name'),
            'room' => $class->room,
            'shift' => $shift,
            'time' => $time,
            'batch' => $class->batch,
            'year' => $class->year_level,
            'semester' => $class->semester,
            'academic_year' => $class->academic_year,
            'class_name' => $class->name,
            'term_start' => ($class->start_date ?? $start)->toDateString(),
            'term_end' => $end->toDateString(),
            'makeup_from' => $makeups->first(),
            'makeup_to' => $makeups->last(),
        ];
    }

    public static function score(int $present, int $excused, int $held): float
    {
        return $held > 0 ? round(10 * ($present + $excused) / $held, 2) : 0.0;
    }

    /**
     * Save (or clear) attendance cells for one date. The sheet auto-saves each
     * click with a JSON request; a normal form post is still supported.
     */
    public function store(Request $request, SchoolClass $schoolClass): RedirectResponse|JsonResponse
    {
        $data = $request->validate([
            'date' => ['required', 'date', 'before_or_equal:today'],
            'records' => ['present', 'array'],
            'records.*.enrollment_id' => ['required', 'integer'],
            'records.*.session' => ['nullable', 'integer', 'in:1,2'],
            'records.*.status' => ['nullable', Rule::in(Attendance::STATUSES)],
            'records.*.remarks' => ['nullable', 'string', 'max:255'],
        ]);

        // Make-up class on that date, otherwise the timetable lesson of that weekday.
        $lesson = $schoolClass->lessonOn($data['date']);
        if (! $lesson) {
            abort(422, 'This class has no lesson on that day.');
        }
        if ($lesson['holiday']) {
            abort(422, 'That day is marked as a holiday for this course.');
        }
        $this->authorizeCourse($request, $schoolClass, $lesson['course_id']);
        $maxSession = max(1, (int) $lesson['sessions']);
        $courseCode = Course::whereKey($lesson['course_id'])->value('code');

        $validIds = $schoolClass->enrollments()->pluck('id')->map(fn ($id) => (int) $id)->all();

        foreach ($data['records'] as $row) {
            if (! in_array((int) $row['enrollment_id'], $validIds, true)) {
                continue;
            }

            $session = (int) ($row['session'] ?? 1);
            if ($session > $maxSession) {
                continue; // this lesson day has only one session
            }

            // whereDate(): date columns may be stored with a time part
            $record = Attendance::where('enrollment_id', $row['enrollment_id'])
                ->whereDate('date', $data['date'])
                ->where('session', $session)
                ->first();

            if (empty($row['status'])) {
                $record?->delete(); // cleared cell

                continue;
            }

            ($record ?? new Attendance(['enrollment_id' => $row['enrollment_id'], 'date' => $data['date'], 'session' => $session]))
                ->fill([
                    'course_id' => $lesson['course_id'],
                    'status' => $row['status'],
                    'remarks' => array_key_exists('remarks', $row) ? $row['remarks'] : $record?->remarks,
                    'recorded_by' => $request->user()->id,
                ])->save();
        }

        // Auto-save sends many small requests: log once per class/day/user.
        $description = "Recorded {$courseCode} attendance for class {$schoolClass->name} on {$data['date']}";
        $alreadyLogged = ActivityLog::where('user_id', $request->user()->id)
            ->where('action', 'attendance')
            ->where('description', $description)
            ->exists();
        if (! $alreadyLogged) {
            Activity::log('attendance', $description, $schoolClass);
        }

        if ($request->wantsJson()) {
            return response()->json(['saved' => count($data['records'])]);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Attendance saved.']);

        return back();
    }

    /**
     * Copy each student's attendance score (/10) into the gradebook.
     */
    public function applyScores(Request $request, SchoolClass $schoolClass): RedirectResponse
    {
        $data = $request->validate(['course_id' => ['required', 'integer']]);
        $courseId = (int) $data['course_id'];
        $this->authorizeCourse($request, $schoolClass, $courseId);

        [, $students] = $this->sheet($schoolClass, $courseId);

        foreach ($students as $s) {
            $grade = Grade::firstOrNew(['enrollment_id' => $s['enrollment_id'], 'course_id' => $courseId]);
            $grade->attendance_score = $s['score'];
            $grade->graded_by = $request->user()->id;
            $grade->save();
        }

        $code = Course::whereKey($courseId)->value('code');
        Activity::log('graded', "Copied {$code} attendance scores to the gradebook for class {$schoolClass->name}", $schoolClass);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Attendance scores copied to the gradebook.']);

        return back();
    }
}
