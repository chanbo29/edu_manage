<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\ClassSchedule;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Grade;
use App\Models\LessonChange;
use App\Models\SchoolClass;
use App\Support\ScopesClassesToTeacher;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class TeacherPortalController extends Controller
{
    use ScopesClassesToTeacher;

    /**
     * Timetable slots this teacher can manage (taught by them, or a course
     * the admin assigned to them).
     *
     * @return Collection<int, ClassSchedule>
     */
    private function mySlots(Request $request): Collection
    {
        return $this->scopeSlots(ClassSchedule::query(), $request)
            ->with([
                'course:id,code,name',
                'teacher:id,name',
                'schoolClass' => fn ($q) => $q->withCount(['enrollments' => fn ($e) => $e->where('status', 'enrolled')]),
            ])
            ->orderBy('day_of_week')
            ->orderBy('start_time')
            ->get();
    }

    /**
     * @return array<string, mixed>
     */
    private function presentSlot(ClassSchedule $s, Collection $takenToday): array
    {
        return [
            'id' => $s->id,
            'class_id' => $s->class_id,
            'class' => $s->schoolClass->name,
            'room' => $s->schoolClass->room,
            'day_of_week' => $s->day_of_week,
            'day' => $s->dayName(),
            'time' => $s->timeRange(),
            'course_id' => $s->course_id,
            'course_code' => $s->course->code,
            'course_name' => $s->course->name,
            'teacher' => $s->teacher?->name,
            'students' => $s->schoolClass->enrollments_count,
            'attendance_taken_today' => $takenToday->contains($s->class_id),
        ];
    }

    public function dashboard(Request $request): Response
    {
        $teacher = $request->user()->teacher;
        $slots = $this->mySlots($request);
        $classIds = $slots->pluck('class_id')->unique();
        $courseIds = $slots->pluck('course_id')->unique();
        $enrollmentIds = Enrollment::whereIn('class_id', $classIds)->pluck('id');

        $attendance = Attendance::whereIn('enrollment_id', $enrollmentIds)->whereIn('course_id', $courseIds);
        $attTotal = (clone $attendance)->count();
        $attPresent = (clone $attendance)->whereIn('status', ['present', 'late'])->count();

        $takenToday = Attendance::query()
            ->join('enrollments', 'enrollments.id', '=', 'attendances.enrollment_id')
            ->whereIn('enrollments.class_id', $classIds)
            ->whereDate('attendances.date', now()->toDateString())
            ->distinct()
            ->pluck('enrollments.class_id')
            ->map(fn ($id) => (int) $id);

        $presented = $slots->map(fn ($s) => $this->presentSlot($s, $takenToday))->values();

        // Today: normal lessons minus holidays, plus make-up classes.
        $todayDate = now()->toDateString();
        $pairs = $slots->map(fn ($s) => $s->class_id.'-'.$s->course_id)->unique();
        $changesToday = LessonChange::whereIn('class_id', $classIds)->whereDate('date', $todayDate)
            ->with(['course:id,code,name', 'schoolClass' => fn ($q) => $q->withCount(['enrollments' => fn ($e) => $e->where('status', 'enrolled')])])
            ->get()
            ->filter(fn ($c) => $pairs->contains($c->class_id.'-'.$c->course_id));
        $holidayPairs = $changesToday->where('type', LessonChange::HOLIDAY)->map(fn ($c) => $c->class_id.'-'.$c->course_id);

        $today = $presented
            ->where('day_of_week', now()->isoWeekday())
            ->reject(fn ($s) => $holidayPairs->contains($s['class_id'].'-'.$s['course_id']))
            ->values()
            ->concat($changesToday->where('type', LessonChange::MAKEUP)->map(fn (LessonChange $c) => [
                'id' => 'makeup-'.$c->id,
                'class_id' => $c->class_id,
                'class' => $c->schoolClass->name,
                'room' => $c->schoolClass->room,
                'day_of_week' => now()->isoWeekday(),
                'day' => 'Make-up',
                'time' => $c->start_time ? trim($c->start_time.'–'.($c->end_time ?? '')) : null,
                'course_id' => $c->course_id,
                'course_code' => $c->course->code,
                'course_name' => $c->course->name,
                'teacher' => null,
                'students' => $c->schoolClass->enrollments_count,
                'attendance_taken_today' => $takenToday->contains($c->class_id),
            ])->values())
            ->values();

        return Inertia::render('dashboard/teacher', [
            'teacher' => $teacher ? $teacher->only(['name', 'teacher_code', 'specialization']) : null,
            'courses' => $teacher
                ? $teacher->courses()->orderBy('code')->get(['courses.id', 'code', 'name'])
                    ->map(fn ($c) => ['id' => $c->id, 'code' => $c->code, 'name' => $c->name])
                : [],
            'stats' => [
                'classes' => $classIds->count(),
                'students' => Enrollment::whereIn('class_id', $classIds)->where('status', 'enrolled')->distinct('student_id')->count('student_id'),
                'attendanceRate' => $attTotal ? round($attPresent / $attTotal * 100, 1) : 0,
                'averageScore' => round((float) Grade::whereIn('enrollment_id', $enrollmentIds)->whereIn('course_id', $courseIds)->avg('total_score'), 1),
            ],
            'today' => $today,
            'holidaysToday' => $changesToday->where('type', LessonChange::HOLIDAY)
                ->map(fn ($c) => "{$c->course->code} · {$c->schoolClass->name}".($c->note ? " ({$c->note})" : ''))->values(),
            'slots' => $presented,
        ]);
    }

    public function classes(Request $request): Response
    {
        $slots = $this->mySlots($request)->map(fn ($s) => $this->presentSlot($s, collect()));

        $classes = $slots->groupBy('class_id')->map(function ($group) {
            $first = $group->first();

            return [
                'id' => $first['class_id'],
                'name' => $first['class'],
                'room' => $first['room'],
                'students' => $first['students'],
                'slots' => $group->values(),
            ];
        })->values();

        return Inertia::render('teacher/classes', ['classes' => $classes]);
    }

    public function show(Request $request, SchoolClass $schoolClass): Response
    {
        $this->authorizeClass($request, $schoolClass);

        $allowed = $this->allowedCourseIds($request, $schoolClass);
        $schoolClass->load(['schedules.course:id,code,name', 'schedules.teacher:id,name']);

        $students = $schoolClass->enrollments()
            ->with(['student.user:id,name,email', 'grades' => fn ($q) => $q->whereIn('course_id', $allowed)])
            ->withCount([
                'attendances',
                'attendances as present_count' => fn ($q) => $q->whereIn('status', ['present', 'late']),
            ])
            ->get()
            ->sortBy(fn ($e) => $e->student->user->name)
            ->values()
            ->map(fn ($e) => [
                'id' => $e->id,
                'student_code' => $e->student->student_code,
                'name' => $e->student->user->name,
                'email' => $e->student->user->email,
                'phone' => $e->student->phone,
                'status' => $e->status,
                'attendance' => $e->attendances_count ? round($e->present_count / $e->attendances_count * 100) : null,
                'grades' => $e->grades->mapWithKeys(fn ($g) => [$g->course_id => ['total' => $g->total_score, 'letter' => $g->letter_grade]]),
            ]);

        return Inertia::render('teacher/class-show', [
            'schoolClass' => [
                'id' => $schoolClass->id,
                'name' => $schoolClass->name,
                'room' => $schoolClass->room,
                'term' => "{$schoolClass->semester} {$schoolClass->academic_year}",
                'capacity' => $schoolClass->capacity,
                'timetable' => $schoolClass->schedules->map(fn (ClassSchedule $s) => [
                    'id' => $s->id,
                    'day' => $s->dayName(),
                    'time' => $s->timeRange(),
                    'course_id' => $s->course_id,
                    'course_code' => $s->course->code,
                    'course_name' => $s->course->name,
                    'teacher' => $s->teacher?->name,
                    'mine' => in_array($s->course_id, $allowed, true),
                ])->values(),
            ],
            'myCourses' => Course::whereIn('id', $allowed)->orderBy('code')->get(['id', 'code', 'name']),
            'students' => $students,
        ]);
    }
}
