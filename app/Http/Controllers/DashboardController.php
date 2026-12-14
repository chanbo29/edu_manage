<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\Attendance;
use App\Models\ClassSchedule;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Grade;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\Teacher;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();

        if ($user->isTeacher()) {
            return app(\App\Http\Controllers\Teacher\TeacherPortalController::class)->dashboard($request);
        }

        return $user->isAdmin()
            ? $this->admin()
            : $this->student($request);
    }

    private function admin(): Response
    {
        $attendanceTotal = Attendance::count();
        $attendancePresent = Attendance::whereIn('status', ['present', 'late'])->count();

        $gradeDistribution = Grade::query()
            ->selectRaw('letter_grade, COUNT(*) as total')
            ->groupBy('letter_grade')
            ->pluck('total', 'letter_grade');

        $classesBySize = SchoolClass::query()
            ->withCount('enrollments')
            ->orderByDesc('enrollments_count')
            ->limit(6)
            ->get()
            ->map(fn (SchoolClass $schoolClass) => [
                'id' => $schoolClass->id,
                'label' => $schoolClass->name,
                'enrolled' => $schoolClass->enrollments_count,
                'capacity' => $schoolClass->capacity,
            ]);

        return Inertia::render('dashboard/admin', [
            'stats' => [
                'students' => Student::count(),
                'activeStudents' => Student::where('status', 'active')->count(),
                'teachers' => Teacher::count(),
                'courses' => Course::count(),
                'classes' => SchoolClass::count(),
                'enrollments' => Enrollment::count(),
                'attendanceRate' => $attendanceTotal ? round($attendancePresent / $attendanceTotal * 100, 1) : 0,
                'averageScore' => round((float) Grade::avg('total_score'), 1),
            ],
            'gradeDistribution' => collect(['A', 'B+', 'B', 'C+', 'C', 'D', 'F'])
                ->map(fn ($letter) => ['grade' => $letter, 'total' => (int) ($gradeDistribution[$letter] ?? 0)]),
            'classesBySize' => $classesBySize,
            'recentActivity' => ActivityLog::with('user:id,name')
                ->latest('created_at')
                ->limit(8)
                ->get(['id', 'user_id', 'action', 'description', 'created_at']),
            'recentStudents' => Student::with('user:id,name,email')
                ->latest()
                ->limit(5)
                ->get(['id', 'user_id', 'student_code', 'status', 'created_at']),
        ]);
    }

    private function student(Request $request): Response
    {
        $student = $request->user()->student;

        if (! $student) {
            return Inertia::render('dashboard/student', ['student' => null]);
        }

        $enrollments = $student->enrollments()
            ->with([
                'schoolClass.schedules.course:id,code,name,credits',
                'schoolClass.schedules.teacher:id,name',
                'grades.course:id,code,credits',
            ])
            ->withCount([
                'attendances',
                'attendances as present_count' => fn ($q) => $q->whereIn('status', ['present', 'late']),
            ])
            ->get();

        $active = $enrollments->where('status', 'enrolled');
        $grades = $enrollments->flatMap->grades;
        $attendanceTotal = $enrollments->sum('attendances_count');
        $attendancePresent = $enrollments->sum('present_count');
        $today = now()->isoWeekday();

        $timetable = $active->flatMap(function (Enrollment $e) use ($grades) {
            return $e->schoolClass->schedules->map(function (ClassSchedule $s) use ($e, $grades) {
                $grade = $grades->first(fn ($g) => $g->enrollment_id == $e->id && $g->course_id == $s->course_id);

                return [
                    'id' => $s->id,
                    'day_of_week' => $s->day_of_week,
                    'day' => $s->dayName(),
                    'class' => $e->schoolClass->name,
                    'room' => $e->schoolClass->room,
                    'course' => $s->course->code.' — '.$s->course->name,
                    'teacher' => $s->teacher?->name,
                    'time' => $s->timeRange(),
                    'total' => $grade?->total_score,
                    'letter' => $grade?->letter_grade,
                ];
            });
        })->sortBy('day_of_week')->values();

        return Inertia::render('dashboard/student', [
            'student' => [
                'student_code' => $student->student_code,
                'status' => $student->status,
                'enrollment_date' => $student->enrollment_date?->format('Y-m-d'),
                'classes' => $active->map(fn ($e) => $e->schoolClass->name)->values(),
            ],
            'stats' => [
                'courses' => $timetable->pluck('course')->unique()->count(),
                'credits' => $active->flatMap(fn ($e) => $e->schoolClass->schedules->pluck('course'))
                    ->unique('id')->sum('credits'),
                'gpa' => self::gpa($grades),
                'attendanceRate' => $attendanceTotal ? round($attendancePresent / $attendanceTotal * 100, 1) : 0,
            ],
            'today' => $timetable->where('day_of_week', $today)->values(),
            'timetable' => $timetable,
        ]);
    }

    /**
     * Credit-weighted GPA on a 4.0 scale.
     *
     * @param  \Illuminate\Support\Collection<int, Grade>  $grades  grades with `course` loaded
     */
    public static function gpa($grades): float
    {
        $credits = $grades->sum(fn (Grade $g) => $g->course?->credits ?? 0);

        if ($credits === 0) {
            return 0.0;
        }

        $points = $grades->sum(fn (Grade $g) => Grade::pointsFor($g->letter_grade) * ($g->course?->credits ?? 0));

        return round($points / $credits, 2);
    }
}
