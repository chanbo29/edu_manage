<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Enrollment;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Support\Activity;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class EnrollmentController extends Controller
{
    public function store(Request $request, SchoolClass $schoolClass): RedirectResponse
    {
        $data = $request->validate([
            'student_ids' => ['required', 'array', 'min:1'],
            'student_ids.*' => ['integer', 'exists:students,id'],
        ]);

        $current = $schoolClass->enrollments()->count();
        $requested = collect($data['student_ids'])->map(fn ($id) => (int) $id)->unique();
        $alreadyInThisClass = $schoolClass->enrollments()->pluck('student_id')->map(fn ($id) => (int) $id);
        $blocked = $schoolClass->unavailableStudentIds()->diff($alreadyInThisClass);

        // A student can only be in one class per semester.
        $conflicts = $requested->intersect($blocked);
        if ($conflicts->isNotEmpty()) {
            $names = Student::with('user:id,name')->whereIn('id', $conflicts)->get()->map(fn ($s) => $s->user->name)->join(', ');
            Inertia::flash('toast', ['type' => 'error', 'message' => "Already enrolled in another class this semester: {$names}"]);

            return back();
        }

        $newIds = $requested->diff($alreadyInThisClass)->values();

        if ($current + $newIds->count() > $schoolClass->capacity) {
            Inertia::flash('toast', ['type' => 'error', 'message' => "Class capacity is {$schoolClass->capacity}. Only ".max(0, $schoolClass->capacity - $current).' seat(s) left.']);

            return back();
        }

        foreach ($newIds as $studentId) {
            $schoolClass->enrollments()->create([
                'student_id' => $studentId,
                'enrolled_at' => now()->toDateString(),
                'status' => 'enrolled',
            ]);
        }

        Activity::log('enrolled', "Enrolled {$newIds->count()} student(s) in class {$schoolClass->name}", $schoolClass);
        Inertia::flash('toast', ['type' => 'success', 'message' => "{$newIds->count()} student(s) enrolled."]);

        return back();
    }

    public function update(Request $request, Enrollment $enrollment): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['enrolled', 'dropped', 'completed'])],
        ]);

        $enrollment->update($data);

        Activity::log('updated', "Changed enrollment #{$enrollment->id} status to {$data['status']}", $enrollment);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Enrollment updated.']);

        return back();
    }

    public function destroy(Enrollment $enrollment): RedirectResponse
    {
        $enrollment->load(['student.user:id,name', 'schoolClass:id,name']);
        $label = "{$enrollment->student->user->name} from {$enrollment->schoolClass->name}";
        $enrollment->delete();

        Activity::log('unenrolled', "Removed {$label}");
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Student removed from class.']);

        return back();
    }
}
