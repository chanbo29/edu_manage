<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ClassSchedule;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\Teacher;
use App\Support\Activity;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;
use Inertia\Inertia;
use Inertia\Response;

class ClassController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $courseId = $request->integer('course_id') ?: null;

        $classes = SchoolClass::query()
            ->with(['schedules.course:id,code,name', 'schedules.teacher:id,name'])
            ->withCount('enrollments')
            ->when($search, fn ($q) => $q->where(fn ($q) => $q
                ->where('name', 'like', "%{$search}%")
                ->orWhere('room', 'like', "%{$search}%")
                ->orWhereHas('schedules.course', fn ($c) => $c->where('name', 'like', "%{$search}%")->orWhere('code', 'like', "%{$search}%"))
                ->orWhereHas('schedules.teacher', fn ($t) => $t->where('name', 'like', "%{$search}%"))))
            ->when($courseId, fn ($q) => $q->whereHas('schedules', fn ($s) => $s->where('course_id', $courseId)))
            ->latest()
            ->paginate(10)
            ->withQueryString()
            ->through(fn (SchoolClass $c) => $this->present($c));

        return Inertia::render('admin/classes/index', [
            'classes' => $classes,
            'filters' => ['search' => $search, 'course_id' => $courseId],
            ...$this->formOptions(),
        ]);
    }

    public function show(SchoolClass $schoolClass): Response
    {
        $schoolClass->load(['schedules.course:id,code,name,credits', 'schedules.teacher:id,name,email']);

        $enrollments = $schoolClass->enrollments()
            ->with(['student.user:id,name,email', 'grades'])
            ->withCount([
                'attendances',
                'attendances as present_count' => fn ($q) => $q->whereIn('status', ['present', 'late']),
            ])
            ->get()
            ->sortBy(fn (Enrollment $e) => $e->student->user->name)
            ->values()
            ->map(fn (Enrollment $e) => [
                'id' => $e->id,
                'status' => $e->status,
                'student' => [
                    'id' => $e->student->id,
                    'student_code' => $e->student->student_code,
                    'name' => $e->student->user->name,
                    'email' => $e->student->user->email,
                ],
                'attendance' => $e->attendances_count ? round($e->present_count / $e->attendances_count * 100) : null,
                'average' => $e->grades->count() ? round($e->grades->avg('total_score'), 1) : null,
                'grades' => $e->grades->mapWithKeys(fn ($g) => [$g->course_id => $g->letter_grade]),
            ]);

        $unavailable = $schoolClass->unavailableStudentIds();
        $inOtherClasses = Student::where('status', 'active')
            ->whereIn('id', $unavailable)
            ->whereNotIn('id', $schoolClass->enrollments()->pluck('student_id'))
            ->count();

        $availableStudents = Student::query()
            ->with('user:id,name')
            ->where('status', 'active')
            ->whereNotIn('id', $unavailable)
            ->get(['id', 'user_id', 'student_code'])
            ->map(fn (Student $s) => ['id' => $s->id, 'label' => "{$s->student_code} — {$s->user->name}"])
            ->sortBy('label')
            ->values();

        return Inertia::render('admin/classes/show', [
            'schoolClass' => $this->present($schoolClass),
            'enrollments' => $enrollments,
            'availableStudents' => $availableStudents,
            'inOtherClasses' => $inOtherClasses,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);

        $class = DB::transaction(function () use ($data) {
            $class = SchoolClass::create(collect($data)->except('schedules')->all());
            $this->syncSchedules($class, $data['schedules']);

            return $class;
        });

        Activity::log('created', "Created class {$class->name} with ".count($data['schedules']).' timetable day(s)', $class);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Class created.']);

        return back();
    }

    public function update(Request $request, SchoolClass $schoolClass): RedirectResponse
    {
        $data = $this->validated($request, $schoolClass);

        DB::transaction(function () use ($schoolClass, $data) {
            $schoolClass->update(collect($data)->except('schedules')->all());
            $this->syncSchedules($schoolClass, $data['schedules']);
        });

        Activity::log('updated', "Updated class {$schoolClass->name}", $schoolClass);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Class updated.']);

        return back();
    }

    public function destroy(SchoolClass $schoolClass): RedirectResponse
    {
        $name = $schoolClass->name;
        $schoolClass->delete();

        Activity::log('deleted', "Deleted class {$name}");
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Class deleted.']);

        return to_route('admin.classes.index');
    }

    /**
     * @param  array<int, array<string, mixed>>  $rows
     */
    private function syncSchedules(SchoolClass $class, array $rows): void
    {
        $class->schedules()->delete();

        foreach ($rows as $row) {
            $class->schedules()->create([
                'day_of_week' => (int) $row['day_of_week'],
                'course_id' => (int) $row['course_id'],
                'teacher_id' => $row['teacher_id'] ?: null,
                'start_time' => $row['start_time'] ?: null,
                'end_time' => $row['end_time'] ?: null,
                'sessions' => (int) ($row['sessions'] ?? 2) ?: 2,
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function present(SchoolClass $c): array
    {
        return [
            'id' => $c->id,
            'name' => $c->name,
            'room' => $c->room,
            'semester' => $c->semester,
            'academic_year' => $c->academic_year,
            'capacity' => $c->capacity,
            'status' => $c->status,
            'start_date' => $c->start_date?->format('Y-m-d'),
            'weeks' => $c->weeks ?? 15,
            'faculty' => $c->faculty,
            'major' => $c->major,
            'batch' => $c->batch,
            'year_level' => $c->year_level,
            'shift' => $c->shift,
            'enrollments_count' => $c->enrollments_count ?? $c->enrollments()->count(),
            'schedules' => $c->schedules->map(fn (ClassSchedule $s) => [
                'id' => $s->id,
                'day_of_week' => $s->day_of_week,
                'day' => $s->dayName(),
                'course_id' => $s->course_id,
                'course_code' => $s->course?->code,
                'course_name' => $s->course?->name,
                'teacher_id' => $s->teacher_id,
                'teacher' => $s->teacher?->name,
                'start_time' => $s->start_time,
                'end_time' => $s->end_time,
                'sessions' => $s->sessions ?? 2,
            ])->values(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function formOptions(): array
    {
        return [
            'courses' => Course::with('teachers:id')->orderBy('code')->get(['id', 'code', 'name'])
                ->map(fn (Course $c) => [
                    'id' => $c->id,
                    'code' => $c->code,
                    'name' => $c->name,
                    'teacher_ids' => $c->teachers->pluck('id'),
                ]),
            'teachers' => Teacher::where('status', 'active')->orderBy('name')->get(['id', 'name']),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?SchoolClass $class = null): array
    {
        $validator = validator($request->all(), [
            'name' => [
                'required', 'string', 'max:80',
                Rule::unique('classes')
                    ->where(fn ($q) => $q
                        ->where('semester', $request->input('semester'))
                        ->where('academic_year', $request->input('academic_year')))
                    ->ignore($class?->id),
            ],
            'room' => ['nullable', 'string', 'max:50'],
            'semester' => ['required', Rule::in(['Semester 1', 'Semester 2', 'Summer'])],
            'academic_year' => ['required', 'string', 'max:20', 'regex:/^\d{4}-\d{4}$/'],
            'capacity' => ['required', 'integer', 'min:1', 'max:500'],
            'status' => ['required', Rule::in(['open', 'closed', 'completed'])],
            'start_date' => ['nullable', 'date'],
            'weeks' => ['nullable', 'integer', 'min:1', 'max:30'],
            'faculty' => ['nullable', 'string', 'max:255'],
            'major' => ['nullable', 'string', 'max:255'],
            'batch' => ['nullable', 'string', 'max:30'],
            'year_level' => ['nullable', 'string', 'max:10'],
            'shift' => ['nullable', Rule::in(['Morning', 'Afternoon', 'Evening', 'Weekend'])],
            'schedules' => ['required', 'array', 'min:1', 'max:7'],
            'schedules.*.day_of_week' => ['required', 'integer', 'between:1,7', 'distinct'],
            'schedules.*.course_id' => ['required', 'integer', 'exists:courses,id'],
            'schedules.*.teacher_id' => ['nullable', 'integer', 'exists:teachers,id'],
            'schedules.*.start_time' => ['nullable', 'date_format:H:i'],
            'schedules.*.end_time' => ['nullable', 'date_format:H:i'],
            'schedules.*.sessions' => ['nullable', 'integer', 'in:1,2'],
        ], [
            'name.unique' => 'A class with this name already exists in that semester.',
            'academic_year.regex' => 'Use the format 2026-2027.',
            'schedules.required' => 'Add at least one day to the timetable.',
            'schedules.min' => 'Add at least one day to the timetable.',
            'schedules.*.day_of_week.distinct' => 'Only one course per day — this day is used twice.',
            'schedules.*.course_id.required' => 'Choose a course.',
        ]);

        $validator->after(function (Validator $v) use ($request) {
            foreach ($request->input('schedules', []) as $i => $row) {
                if (! empty($row['start_time']) && ! empty($row['end_time']) && $row['end_time'] <= $row['start_time']) {
                    $v->errors()->add("schedules.{$i}.end_time", 'End time must be after start time.');
                }
            }
        });

        $data = $validator->validate();
        $data['weeks'] = (int) ($data['weeks'] ?? 15) ?: 15;

        return $data;
    }
}
