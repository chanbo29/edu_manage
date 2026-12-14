<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Student;
use App\Models\User;
use App\Support\Activity;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class StudentController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $status = $request->string('status')->toString();

        $students = Student::query()
            ->with('user:id,name,email')
            ->withCount('enrollments')
            ->when($search, function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('student_code', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%")
                        ->orWhereHas('user', fn ($u) => $u->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%"));
                });
            })
            ->when($status, fn ($q) => $q->where('status', $status))
            ->latest()
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('admin/students/index', [
            'students' => $students,
            'filters' => ['search' => $search, 'status' => $status],
            'nextCode' => Student::nextCode(),
        ]);
    }

    public function show(Student $student): Response
    {
        $student->load([
            'user:id,name,email',
            'enrollments.schoolClass.schedules.course:id,code,name,credits',
            'enrollments.schoolClass.schedules.teacher:id,name',
            'enrollments.grades.course:id,code,name,credits',
        ]);

        $student->enrollments->loadCount([
            'attendances',
            'attendances as present_count' => fn ($q) => $q->whereIn('status', ['present', 'late']),
        ]);

        $classes = $student->enrollments->map(fn ($e) => [
            'id' => $e->id,
            'class_id' => $e->schoolClass->id,
            'name' => $e->schoolClass->name,
            'term' => "{$e->schoolClass->semester} {$e->schoolClass->academic_year}",
            'status' => $e->status,
            'attendance' => $e->attendances_count ? round($e->present_count / $e->attendances_count * 100) : null,
            'courses' => $e->schoolClass->schedules->unique('course_id')->map(function ($s) use ($e) {
                $g = $e->grades->firstWhere('course_id', $s->course_id);

                return [
                    'course_id' => $s->course_id,
                    'day' => $s->dayName(),
                    'code' => $s->course->code,
                    'name' => $s->course->name,
                    'teacher' => $s->teacher?->name,
                    'total' => $g?->total_score,
                    'letter' => $g?->letter_grade,
                ];
            })->values(),
        ]);

        return Inertia::render('admin/students/show', [
            'student' => $student->only([
                'id', 'student_code', 'gender', 'phone', 'address', 'guardian_name',
                'guardian_phone', 'status',
            ]) + [
                'date_of_birth' => $student->date_of_birth?->format('Y-m-d'),
                'enrollment_date' => $student->enrollment_date?->format('Y-m-d'),
                'user' => $student->user->only(['id', 'name', 'email']),
            ],
            'classes' => $classes,
            'gpa' => \App\Http\Controllers\DashboardController::gpa($student->enrollments->flatMap->grades),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);

        $student = DB::transaction(function () use ($data) {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => $data['password'],
                'role' => User::ROLE_STUDENT,
            ]);
            $user->forceFill(['email_verified_at' => now()])->save();

            return $user->student()->create(collect($data)->except(['name', 'email', 'password'])->all());
        });

        Activity::log('created', "Created student {$student->student_code} ({$data['name']})", $student);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Student created.']);

        return back();
    }

    public function update(Request $request, Student $student): RedirectResponse
    {
        $data = $this->validated($request, $student);

        DB::transaction(function () use ($data, $student) {
            $userData = ['name' => $data['name'], 'email' => $data['email']];
            if (! empty($data['password'])) {
                $userData['password'] = $data['password'];
            }
            $student->user->update($userData);
            $student->update(collect($data)->except(['name', 'email', 'password'])->all());
        });

        Activity::log('updated', "Updated student {$student->student_code} ({$data['name']})", $student);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Student updated.']);

        return back();
    }

    public function destroy(Student $student): RedirectResponse
    {
        $label = "{$student->student_code} ({$student->user->name})";

        // Deleting the user cascades to the student, enrollments, grades and attendances.
        $student->user->delete();

        Activity::log('deleted', "Deleted student {$label}");
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Student deleted.']);

        return to_route('admin.students.index');
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?Student $student = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($student?->user_id)],
            'password' => [$student ? 'nullable' : 'required', 'string', 'min:8'],
            'student_code' => ['required', 'string', 'max:20', Rule::unique('students', 'student_code')->ignore($student?->id)],
            'gender' => ['nullable', Rule::in(['male', 'female', 'other'])],
            'date_of_birth' => ['nullable', 'date', 'before:today'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:255'],
            'guardian_name' => ['nullable', 'string', 'max:255'],
            'guardian_phone' => ['nullable', 'string', 'max:30'],
            'enrollment_date' => ['nullable', 'date'],
            'status' => ['required', Rule::in(['active', 'inactive', 'graduated', 'suspended'])],
        ]);
    }
}
