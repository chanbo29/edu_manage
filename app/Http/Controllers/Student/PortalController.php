<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Http\Controllers\DashboardController;
use App\Models\ClassSchedule;
use App\Models\Enrollment;
use App\Models\Grade;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class PortalController extends Controller
{
    /** My classes + their weekly timetable. */
    public function classes(Request $request): Response
    {
        $student = $request->user()->student;

        $classes = $student
            ? $student->enrollments()
                ->with([
                    'schoolClass.schedules.course:id,code,name,credits,description',
                    'schoolClass.schedules.teacher:id,name,email',
                ])
                ->get()
                ->map(fn (Enrollment $e) => [
                    'id' => $e->id,
                    'status' => $e->status,
                    'enrolled_at' => $e->enrolled_at?->format('Y-m-d'),
                    'name' => $e->schoolClass->name,
                    'room' => $e->schoolClass->room,
                    'term' => "{$e->schoolClass->semester} {$e->schoolClass->academic_year}",
                    'timetable' => $e->schoolClass->schedules->map(fn (ClassSchedule $s) => [
                        'id' => $s->id,
                        'day_of_week' => $s->day_of_week,
                        'day' => $s->dayName(),
                        'time' => $s->timeRange(),
                        'course_code' => $s->course->code,
                        'course_name' => $s->course->name,
                        'credits' => $s->course->credits,
                        'teacher' => $s->teacher?->name,
                        'teacher_email' => $s->teacher?->email,
                    ])->values(),
                ])
            : collect();

        return Inertia::render('student/classes', [
            'classes' => $classes,
            'today' => now()->isoWeekday(),
        ]);
    }

    /** One row per course of every class the student is in. */
    public function grades(Request $request): Response
    {
        $student = $request->user()->student;

        $enrollments = $student
            ? $student->enrollments()
                ->with(['schoolClass.schedules.course:id,code,name,credits', 'grades.course:id,code,credits'])
                ->get()
            : collect();

        /** @var Collection<int, Grade> $allGrades */
        $allGrades = $enrollments->flatMap->grades;

        $rows = $enrollments->flatMap(function (Enrollment $e) {
            return $e->schoolClass->schedules
                ->unique('course_id')
                ->map(function (ClassSchedule $s) use ($e) {
                    $g = $e->grades->firstWhere('course_id', $s->course_id);

                    return [
                        'id' => $e->id.'-'.$s->course_id,
                        'course_code' => $s->course->code,
                        'course_name' => $s->course->name,
                        'credits' => $s->course->credits,
                        'semester' => $e->schoolClass->name.' · '.$e->schoolClass->semester.' '.$e->schoolClass->academic_year,
                        'attendance_score' => $g?->attendance_score,
                        'assignment_score' => $g?->assignment_score,
                        'midterm_score' => $g?->midterm_score,
                        'final_score' => $g?->final_score,
                        'total_score' => $g?->total_score,
                        'letter_grade' => $g?->letter_grade,
                        'remarks' => $g?->remarks,
                    ];
                });
        })->values();

        return Inertia::render('student/grades', [
            'gpa' => DashboardController::gpa($allGrades),
            'grades' => $rows,
        ]);
    }

    public function attendance(Request $request): Response
    {
        $student = $request->user()->student;

        $records = $student
            ? $student->attendances()
                ->with(['course:id,code,name', 'enrollment.schoolClass:id,name'])
                ->orderByDesc('date')
                ->orderBy('session')
                ->limit(300)
                ->get()
            : collect();

        $summary = collect(['present', 'absent', 'late', 'excused'])
            ->mapWithKeys(fn ($s) => [$s => $records->where('status', $s)->count()]);

        return Inertia::render('student/attendance', [
            'summary' => $summary,
            'rate' => $records->count()
                ? round(($summary['present'] + $summary['late']) / $records->count() * 100, 1)
                : 0,
            'records' => $records->map(fn ($r) => [
                'id' => $r->id,
                'date' => $r->date->format('Y-m-d').' · S'.($r->session ?: 1),
                'status' => $r->status,
                'remarks' => $r->remarks,
                'course' => ($r->course ? $r->course->code.' — '.$r->course->name : '—')
                    .' · '.$r->enrollment->schoolClass->name,
            ])->values(),
        ]);
    }
}
