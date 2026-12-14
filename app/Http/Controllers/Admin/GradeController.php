<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Grade;
use App\Models\SchoolClass;
use App\Support\Activity;
use App\Support\ScopesClassesToTeacher;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Gradebook for one class + one course of its timetable.
 * Shared by admins (/admin/grades) and teachers (/teacher/grades).
 */
class GradeController extends Controller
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
        $rows = collect();

        if ($selected) {
            $allowed = $this->allowedCourseIds($request, $selected);
            $courses = Course::whereIn('id', $allowed)->orderBy('code')->get(['id', 'code', 'name'])
                ->map(fn (Course $c) => ['id' => $c->id, 'label' => "{$c->code} — {$c->name}"]);

            $courseId = in_array($request->integer('course_id'), $allowed, true)
                ? $request->integer('course_id')
                : ($courses->first()['id'] ?? null);

            if ($courseId) {
                $rows = $selected->enrollments()
                    ->with(['student.user:id,name', 'grades' => fn ($q) => $q->where('course_id', $courseId)])
                    ->get()
                    ->sortBy(fn ($e) => $e->student->user->name)
                    ->values()
                    ->map(function ($e) {
                        $g = $e->grades->first();

                        return [
                            'enrollment_id' => $e->id,
                            'student_code' => $e->student->student_code,
                            'name' => $e->student->user->name,
                            'attendance_score' => $g?->attendance_score ?? 0,
                            'assignment_score' => $g?->assignment_score ?? 0,
                            'midterm_score' => $g?->midterm_score ?? 0,
                            'final_score' => $g?->final_score ?? 0,
                            'total_score' => $g?->total_score,
                            'letter_grade' => $g?->letter_grade,
                            'remarks' => $g?->remarks ?? '',
                        ];
                    });
            }
        }

        return Inertia::render('admin/grades/index', [
            'classes' => $classes,
            'classId' => $selected?->id,
            'courses' => $courses,
            'courseId' => $courseId,
            'base' => $this->basePath($request),
            'rows' => $rows,
        ]);
    }

    public function update(Request $request, SchoolClass $schoolClass): RedirectResponse
    {
        $data = $request->validate([
            'course_id' => ['required', 'integer'],
            'grades' => ['present', 'array'],
            'grades.*.enrollment_id' => ['required', 'integer'],
            'grades.*.attendance_score' => ['required', 'numeric', 'min:0', 'max:10'],
            'grades.*.assignment_score' => ['required', 'numeric', 'min:0', 'max:20'],
            'grades.*.midterm_score' => ['required', 'numeric', 'min:0', 'max:30'],
            'grades.*.final_score' => ['required', 'numeric', 'min:0', 'max:40'],
            'grades.*.remarks' => ['nullable', 'string', 'max:255'],
        ]);

        $courseId = (int) $data['course_id'];
        $this->authorizeCourse($request, $schoolClass, $courseId);

        $validIds = $schoolClass->enrollments()->pluck('id')->map(fn ($id) => (int) $id)->all();

        foreach ($data['grades'] as $row) {
            if (! in_array((int) $row['enrollment_id'], $validIds, true)) {
                continue;
            }

            Grade::updateOrCreate(
                ['enrollment_id' => $row['enrollment_id'], 'course_id' => $courseId],
                [
                    'attendance_score' => $row['attendance_score'],
                    'assignment_score' => $row['assignment_score'],
                    'midterm_score' => $row['midterm_score'],
                    'final_score' => $row['final_score'],
                    'remarks' => $row['remarks'] ?? null,
                    'graded_by' => $request->user()->id,
                ],
            );
        }

        $course = Course::find($courseId);
        Activity::log('graded', "Saved {$course?->code} grades for class {$schoolClass->name}", $schoolClass);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Grades saved.']);

        return back();
    }
}
