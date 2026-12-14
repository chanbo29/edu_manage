<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A holiday (cancelled lesson) or make-up class for one course of a class.
 */
class LessonChange extends Model
{
    public const HOLIDAY = 'holiday';

    public const MAKEUP = 'makeup';

    protected $fillable = [
        'class_id', 'course_id', 'date', 'type', 'sessions', 'start_time', 'end_time', 'note', 'created_by',
    ];

    protected function casts(): array
    {
        return [
            'date' => 'date:Y-m-d',
            'class_id' => 'integer',
            'course_id' => 'integer',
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

    /** @return BelongsTo<User, $this> */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
