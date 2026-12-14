<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Support\Activity;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CourseController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();

        $courses = Course::query()
            ->with('teachers:id,name')
            ->withCount(['classes' => fn ($q) => $q->select(\Illuminate\Support\Facades\DB::raw('count(distinct classes.id)'))])
            ->when($search, fn ($q) => $q->where(fn ($q) => $q
                ->where('name', 'like', "%{$search}%")
                ->orWhere('code', 'like', "%{$search}%")))
            ->orderBy('code')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('admin/courses/index', [
            'courses' => $courses,
            'filters' => ['search' => $search],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $course = Course::create($this->validated($request));

        Activity::log('created', "Created course {$course->code} {$course->name}", $course);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Course created.']);

        return back();
    }

    public function update(Request $request, Course $course): RedirectResponse
    {
        $course->update($this->validated($request, $course));

        Activity::log('updated', "Updated course {$course->code} {$course->name}", $course);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Course updated.']);

        return back();
    }

    public function destroy(Course $course): RedirectResponse
    {
        if ($course->classes()->exists()) {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'Cannot delete a course that still has classes.']);

            return back();
        }

        $label = "{$course->code} {$course->name}";
        $course->delete();

        Activity::log('deleted', "Deleted course {$label}");
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Course deleted.']);

        return back();
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?Course $course = null): array
    {
        return $request->validate([
            'code' => ['required', 'string', 'max:20', Rule::unique('courses')->ignore($course?->id)],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'credits' => ['required', 'integer', 'min:1', 'max:10'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
        ]);
    }
}
