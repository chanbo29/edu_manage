<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * One row of a class timetable: on `day_of_week` the class studies `course`
 * with `teacher`.
 */
class ClassSchedule extends Model
{
    public const DAYS = [
        1 => 'Monday', 2 => 'Tuesday', 3 => 'Wednesday', 4 => 'Thursday',
        5 => 'Friday', 6 => 'Saturday', 7 => 'Sunday',
    ];

    protected $fillable = ['class_id', 'day_of_week', 'course_id', 'teacher_id', 'start_time', 'end_time', 'sessions'];

    protected function casts(): array
    {
        return [
            'class_id' => 'integer',
            'day_of_week' => 'integer',
            'course_id' => 'integer',
            'teacher_id' => 'integer',
            'sessions' => 'integer',
        ];
    }

    /** @return BelongsTo<SchoolClass, $this> */
    public function schoolClass(): BelongsTo
    {
        return $this->belongsTo(SchoolClass::class, 'class_id');
    }

    /** @return BelongsTo<Course, $this> */
    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    /** @return BelongsTo<Teacher, $this> */
    public function teacher(): BelongsTo
    {
        return $this->belongsTo(Teacher::class);
    }

    public function dayName(): string
    {
        return self::DAYS[$this->day_of_week] ?? '';
    }

    public function timeRange(): ?string
    {
        return $this->start_time ? trim($this->start_time.'–'.($this->end_time ?? '')) : null;
    }
}
