<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\Course;
use App\Models\LessonChange;
use App\Models\SchoolClass;
use App\Support\Activity;
use App\Support\ScopesClassesToTeacher;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

/**
 * Holidays (cancelled lessons) and make-up classes for a class + course.
 * Teachers can manage them for their own courses; admins for any course.
 */
class LessonChangeController extends Controller
{
    use ScopesClassesToTeacher;

    public function store(Request $request, SchoolClass $schoolClass): RedirectResponse
    {
        $data = $request->validate([
            'course_id' => ['required', 'integer'],
            'type' => ['required', Rule::in([LessonChange::HOLIDAY, LessonChange::MAKEUP])],
            'date' => ['required', 'date'],
            'sessions' => ['nullable', 'integer', 'in:1,2'],
            'start_time' => ['nullable', 'date_format:H:i'],
            'end_time' => ['nullable', 'date_format:H:i'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        $courseId = (int) $data['course_id'];
        $this->authorizeCourse($request, $schoolClass, $courseId);

        $date = Carbon::parse($data['date'])->toDateString();
        $weekday = Carbon::parse($date)->isoWeekday();
        $regular = $schoolClass->schedules()->where('day_of_week', $weekday)->first();

        $existing = LessonChange::where('class_id', $schoolClass->id)->whereDate('date', $date)->get();

        if ($data['type'] === LessonChange::HOLIDAY) {
            if (! $regular || $regular->course_id !== $courseId) {
                throw ValidationException::withMessages(['date' => 'This course has no normal lesson on that day.']);
            }
            if ($existing->contains(fn ($c) => $c->course_id === $courseId)) {
                throw ValidationException::withMessages(['date' => 'That day is already marked.']);
            }
            if ($this->attendanceTaken($schoolClass, $date)) {
                throw ValidationException::withMessages(['date' => 'Attendance was already taken on that day. Clear it on the sheet first.']);
            }
        } else {
            // One lesson per day: the date must be free (no normal lesson unless it's a holiday, no other make-up).
            $regularIsHoliday = $regular && $existing->contains(
                fn ($c) => $c->type === LessonChange::HOLIDAY && $c->course_id === $regular->course_id
            );
            if ($regular && ! $regularIsHoliday) {
                $code = Course::whereKey($regular->course_id)->value('code');
                throw ValidationException::withMessages(['date' => "This class already has {$code} on that day. Pick a free day."]);
            }
            if ($existing->contains(fn ($c) => $c->type === LessonChange::MAKEUP)) {
                throw ValidationException::withMessages(['date' => 'There is already a make-up class on that day.']);
            }
        }

        $change = LessonChange::create([
            'class_id' => $schoolClass->id,
            'course_id' => $courseId,
            'date' => $date,
            'type' => $data['type'],
            'sessions' => (int) ($data['sessions'] ?? 2) ?: 2,
            'start_time' => $data['start_time'] ?? null,
            'end_time' => $data['end_time'] ?? null,
            'note' => $data['note'] ?? null,
            'created_by' => $request->user()->id,
        ]);

        $code = Course::whereKey($courseId)->value('code');
        $label = $change->type === LessonChange::HOLIDAY ? 'holiday' : 'make-up class';
        Activity::log('timetable', "Added {$label} for {$code} in class {$schoolClass->name} on {$date}", $schoolClass);
        Inertia::flash('toast', ['type' => 'success', 'message' => ucfirst($label).' added.']);

        return back();
    }

    public function destroy(Request $request, LessonChange $lessonChange): RedirectResponse
    {
        $class = $lessonChange->schoolClass;
        $this->authorizeCourse($request, $class, $lessonChange->course_id);

        $date = $lessonChange->date->toDateString();

        // Removing a make-up class would orphan its attendance.
        if ($lessonChange->type === LessonChange::MAKEUP && $this->attendanceTaken($class, $date)) {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'Attendance was taken for this make-up class. Clear it on the sheet first.']);

            return back();
        }

        $label = $lessonChange->type === LessonChange::HOLIDAY ? 'holiday' : 'make-up class';
        $code = Course::whereKey($lessonChange->course_id)->value('code');
        $lessonChange->delete();

        Activity::log('timetable', "Removed {$label} for {$code} in class {$class->name} on {$date}", $class);
        Inertia::flash('toast', ['type' => 'success', 'message' => ucfirst($label).' removed.']);

        return back();
    }

    private function attendanceTaken(SchoolClass $class, string $date): bool
    {
        return Attendance::whereIn('enrollment_id', $class->enrollments()->select('id'))
            ->whereDate('date', $date)
            ->exists();
    }
}
