<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A class is a group of students with a weekly timetable (class_schedules).
 * "Class" is a reserved word in PHP, so the model is named SchoolClass.
 */
class SchoolClass extends Model
{
    protected $table = 'classes';

    protected $fillable = [
        'name', 'room', 'semester', 'academic_year', 'capacity', 'status', 'start_date', 'weeks',
        'faculty', 'major', 'batch', 'year_level', 'shift',
    ];

    protected function casts(): array
    {
        return ['capacity' => 'integer', 'weeks' => 'integer', 'start_date' => 'date:Y-m-d'];
    }

    /** @return HasMany<ClassSchedule, $this> */
    public function schedules(): HasMany
    {
        return $this->hasMany(ClassSchedule::class, 'class_id')->orderBy('day_of_week');
    }

    /** @return BelongsToMany<Course, $this> */
    public function courses(): BelongsToMany
    {
        return $this->belongsToMany(Course::class, 'class_schedules', 'class_id', 'course_id')
            ->withPivot(['day_of_week', 'teacher_id', 'start_time', 'end_time']);
    }

    /** @return HasMany<LessonChange, $this> */
    public function lessonChanges(): HasMany
    {
        return $this->hasMany(LessonChange::class, 'class_id');
    }

    /** @return HasMany<Enrollment, $this> */
    public function enrollments(): HasMany
    {
        return $this->hasMany(Enrollment::class, 'class_id');
    }

    /** @return BelongsToMany<Student, $this> */
    public function students(): BelongsToMany
    {
        return $this->belongsToMany(Student::class, 'enrollments', 'class_id', 'student_id')
            ->withPivot(['id', 'status', 'enrolled_at'])
            ->withTimestamps();
    }

    /** Timetable row for a given date (one course per day), or null. */
    public function scheduleFor(\DateTimeInterface|string $date): ?ClassSchedule
    {
        $day = (int) \Illuminate\Support\Carbon::parse($date)->isoWeekday();

        return $this->schedules()->with(['course:id,code,name', 'teacher:id,name'])->where('day_of_week', $day)->first();
    }

    /**
     * Students who can't be enrolled here: everyone already in this class, plus
     * anyone currently enrolled in another class of the same semester & year
     * (a student belongs to one class per term).
     *
     * @return \Illuminate\Support\Collection<int, int>
     */
    public function unavailableStudentIds(): \Illuminate\Support\Collection
    {
        $inThisClass = Enrollment::where('class_id', $this->id)->pluck('student_id');

        $inOtherClass = Enrollment::query()
            ->where('status', 'enrolled')
            ->whereHas('schoolClass', fn ($q) => $q
                ->where('semester', $this->semester)
                ->where('academic_year', $this->academic_year)
                ->whereKeyNot($this->id))
            ->pluck('student_id');

        return $inThisClass->merge($inOtherClass)->map(fn ($id) => (int) $id)->unique()->values();
    }

    /**
     * Monday of Week 1. Falls back to the week the class was created.
     */
    public function termStart(): \Illuminate\Support\Carbon
    {
        $start = $this->start_date ?? $this->created_at ?? now();

        return \Illuminate\Support\Carbon::parse($start)->startOfWeek(\Carbon\CarbonInterface::MONDAY)->startOfDay();
    }

    /**
     * Every lesson session of a course, in date order. A lesson day has 1 or 2
     * sessions (before / after the break). Holidays stay in the list (flagged,
     * not counted) and make-up classes are added in their week.
     *
     * @return array<int, array{key: string, date: string, session: int, week: int, day: int, holiday: bool, makeup: bool, note: ?string}>
     */
    public function sessionDates(int $courseId): array
    {
        $slots = $this->schedules()->where('course_id', $courseId)->get(['day_of_week', 'sessions'])
            ->sortBy('day_of_week')->values();
        $changes = $this->lessonChanges()->where('course_id', $courseId)->get();
        $holidays = $changes->where('type', LessonChange::HOLIDAY)->keyBy(fn ($c) => $c->date->toDateString());
        $monday = $this->termStart();
        $weeks = max(1, (int) ($this->weeks ?: 15));
        $out = [];

        $push = function (string $date, int $sessions, bool $makeup, ?string $note, bool $holiday) use (&$out, $monday) {
            $d = \Illuminate\Support\Carbon::parse($date);
            for ($n = 1; $n <= max(1, min(2, $sessions)); $n++) {
                $out[] = [
                    'key' => "{$date}#{$n}",
                    'date' => $date,
                    'session' => $n,
                    'week' => intdiv((int) $monday->diffInDays($d, false), 7) + 1,
                    'day' => (int) $d->isoWeekday(),
                    'holiday' => $holiday,
                    'makeup' => $makeup,
                    'note' => $note,
                ];
            }
        };

        for ($w = 0; $w < $weeks; $w++) {
            foreach ($slots as $slot) {
                $date = $monday->copy()->addWeeks($w)->addDays($slot->day_of_week - 1)->toDateString();
                $holiday = $holidays->get($date);
                $push($date, (int) ($slot->sessions ?: 2), false, $holiday?->note, $holiday !== null);
            }
        }

        foreach ($changes->where('type', LessonChange::MAKEUP) as $makeup) {
            $push($makeup->date->toDateString(), (int) ($makeup->sessions ?: 2), true, $makeup->note, false);
        }

        usort($out, fn ($a, $b) => [$a['date'], $a['session']] <=> [$b['date'], $b['session']]);

        return $out;
    }

    /**
     * Which course is taught on a date (make-up first, then the timetable),
     * how many sessions it has, and whether it is a holiday.
     *
     * @return array{course_id: int, sessions: int, holiday: bool, makeup: bool}|null
     */
    public function lessonOn(string $date): ?array
    {
        $makeup = $this->lessonChanges()->where('type', LessonChange::MAKEUP)->whereDate('date', $date)->first();
        if ($makeup) {
            return ['course_id' => $makeup->course_id, 'sessions' => $makeup->sessions ?: 2, 'holiday' => false, 'makeup' => true];
        }

        $schedule = $this->schedules()->where('day_of_week', \Illuminate\Support\Carbon::parse($date)->isoWeekday())->first();
        if (! $schedule) {
            return null;
        }

        $holiday = $this->lessonChanges()->where('type', LessonChange::HOLIDAY)
            ->where('course_id', $schedule->course_id)->whereDate('date', $date)->exists();

        return ['course_id' => $schedule->course_id, 'sessions' => $schedule->sessions ?: 2, 'holiday' => $holiday, 'makeup' => false];
    }
}
