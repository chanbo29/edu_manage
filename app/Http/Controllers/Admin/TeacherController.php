<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Teacher;
use App\Models\User;
use App\Support\Activity;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class TeacherController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();

        $teachers = Teacher::query()
            ->with('courses:id,code,name')
            ->withCount('courses')
            ->when($search, fn ($q) => $q->where(fn ($q) => $q
                ->where('name', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%")
                ->orWhere('teacher_code', 'like', "%{$search}%")
                ->orWhere('specialization', 'like', "%{$search}%")))
            ->latest()
            ->paginate(10)
            ->withQueryString()
            ->through(fn (Teacher $t) => [
                ...$t->only(['id', 'teacher_code', 'name', 'email', 'phone', 'gender', 'specialization', 'status', 'courses_count']),
                'hire_date' => $t->hire_date?->format('Y-m-d'),
                'has_access' => $t->user_id !== null,
                'course_ids' => $t->courses->pluck('id'),
                'course_names' => $t->courses->map(fn ($c) => $c->code)->values(),
            ]);

        return Inertia::render('admin/teachers/index', [
            'teachers' => $teachers,
            'filters' => ['search' => $search],
            'nextCode' => Teacher::nextCode(),
            'courseOptions' => Course::query()
                ->with('teachers:id,name')
                ->withCount(['classes' => fn ($q) => $q->select(\Illuminate\Support\Facades\DB::raw('count(distinct classes.id)'))])
                ->orderBy('code')
                ->get()
                ->map(fn (Course $c) => [
                    'id' => $c->id,
                    'code' => $c->code,
                    'name' => $c->name,
                    'classes_count' => $c->classes_count,
                    'teachers' => $c->teachers->pluck('name'),
                ]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);

        $teacher = DB::transaction(function () use ($data) {
            $teacher = Teacher::create($this->teacherFields($data));
            $this->syncAccess($teacher, $data);
            $teacher->courses()->sync(array_map('intval', $data['course_ids'] ?? []));

            return $teacher;
        });

        Activity::log('created', "Created teacher {$teacher->name}".($teacher->user_id ? ' with portal access' : ''), $teacher);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Teacher created.']);

        return back();
    }

    public function update(Request $request, Teacher $teacher): RedirectResponse
    {
        $data = $this->validated($request, $teacher);

        DB::transaction(function () use ($teacher, $data) {
            $teacher->update($this->teacherFields($data));
            $this->syncAccess($teacher, $data);
            $teacher->courses()->sync(array_map('intval', $data['course_ids'] ?? []));
        });

        $count = count($data['course_ids'] ?? []);
        Activity::log('updated', "Updated teacher {$teacher->name} (access: ".($teacher->user_id ? 'on' : 'off').", {$count} course(s))", $teacher);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Teacher updated.']);

        return back();
    }

    public function destroy(Teacher $teacher): RedirectResponse
    {
        $name = $teacher->name;

        DB::transaction(function () use ($teacher) {
            $user = $teacher->user;
            $teacher->delete(); // course assignments removed; timetable slots become "no teacher"
            $user?->delete();   // remove their login too
        });

        Activity::log('deleted', "Deleted teacher {$name}");
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Teacher deleted.']);

        return back();
    }

    /**
     * Create, update or remove the teacher's login account.
     *
     * @param  array<string, mixed>  $data
     */
    private function syncAccess(Teacher $teacher, array $data): void
    {
        $user = $teacher->user;

        if (! $data['portal_access']) {
            if ($user) {
                $teacher->update(['user_id' => null]);
                $user->delete();
            }

            return;
        }

        $attributes = ['name' => $data['name'], 'email' => $data['email'], 'role' => User::ROLE_TEACHER];
        if (! empty($data['password'])) {
            $attributes['password'] = $data['password'];
        }

        if ($user) {
            $user->update($attributes);
        } else {
            $user = User::create($attributes);
            $user->forceFill(['email_verified_at' => now()])->save();
            $teacher->update(['user_id' => $user->id]);
        }
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function teacherFields(array $data): array
    {
        return collect($data)->only([
            'teacher_code', 'name', 'email', 'phone', 'gender', 'specialization', 'hire_date', 'status',
        ])->all();
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?Teacher $teacher = null): array
    {
        $needsPassword = $request->boolean('portal_access') && ! $teacher?->user_id;

        return $request->validate([
            'teacher_code' => ['required', 'string', 'max:20', Rule::unique('teachers')->ignore($teacher?->id)],
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required', 'email', 'max:255',
                Rule::unique('teachers')->ignore($teacher?->id),
                Rule::unique('users', 'email')->ignore($teacher?->user_id),
            ],
            'phone' => ['nullable', 'string', 'max:30'],
            'gender' => ['nullable', Rule::in(['male', 'female', 'other'])],
            'specialization' => ['nullable', 'string', 'max:255'],
            'hire_date' => ['nullable', 'date'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
            'portal_access' => ['required', 'boolean'],
            'password' => [$needsPassword ? 'required' : 'nullable', 'string', 'min:8'],
            'course_ids' => ['array'],
            'course_ids.*' => ['integer', 'exists:courses,id'],
        ], [
            'password.required' => 'Set a password so this teacher can log in.',
            'email.unique' => 'This email is already used by another account.',
        ]);
    }
}
