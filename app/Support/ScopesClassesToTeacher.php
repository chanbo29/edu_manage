<?php

namespace App\Support;

use App\Models\ClassSchedule;
use App\Models\SchoolClass;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

/**
 * Admins see every class. A teacher sees a class when one of its timetable
 * slots is either taught by them or belongs to a course the admin assigned
 * to them. Inside that class they can only grade / take attendance for
 * those courses.
 */
trait ScopesClassesToTeacher
{
    /** @var array<int, int>|null */
    private ?array $teacherCourseIds = null;

    protected function teacherId(Request $request): int
    {
        return (int) ($request->user()->teacher?->id ?? 0);
    }

    /**
     * @return array<int, int>
     */
    protected function teacherCourseIds(Request $request): array
    {
        return $this->teacherCourseIds ??= $request->user()->teacher
            ?->courses()->pluck('courses.id')->map(fn ($id) => (int) $id)->all() ?? [];
    }

    /**
     * Restrict a class_schedules query to slots the current teacher may manage.
     *
     * @param  Builder<ClassSchedule>  $query
     * @return Builder<ClassSchedule>
     */
    protected function scopeSlots(Builder $query, Request $request): Builder
    {
        if (! $request->user()->isTeacher()) {
            return $query;
        }

        $teacherId = $this->teacherId($request);
        $courseIds = $this->teacherCourseIds($request);

        return $query->where(fn ($q) => $q
            ->where('teacher_id', $teacherId)
            ->orWhereIn('course_id', $courseIds ?: [0]));
    }

    /**
     * @return Builder<SchoolClass>
     */
    protected function classQuery(Request $request): Builder
    {
        $query = SchoolClass::query();

        if ($request->user()->isTeacher()) {
            $query->whereHas('schedules', fn ($q) => $this->scopeSlots($q, $request));
        }

        return $query;
    }

    /**
     * Course ids of the class timetable the current user may manage.
     *
     * @return array<int, int>
     */
    protected function allowedCourseIds(Request $request, SchoolClass $schoolClass): array
    {
        return $this->scopeSlots(ClassSchedule::query()->where('class_id', $schoolClass->id), $request)
            ->pluck('course_id')->map(fn ($id) => (int) $id)->unique()->values()->all();
    }

    protected function authorizeClass(Request $request, SchoolClass $schoolClass): void
    {
        if ($request->user()->isTeacher() && $this->allowedCourseIds($request, $schoolClass) === []) {
            abort(403, 'You do not teach in this class.');
        }
    }

    protected function authorizeCourse(Request $request, SchoolClass $schoolClass, int $courseId): void
    {
        if (! in_array($courseId, $this->allowedCourseIds($request, $schoolClass), true)) {
            abort(403, 'You cannot manage this course in this class.');
        }
    }

    /** URL prefix used by the shared React pages. */
    protected function basePath(Request $request): string
    {
        return $request->user()->isTeacher() ? '/teacher' : '/admin';
    }
}
