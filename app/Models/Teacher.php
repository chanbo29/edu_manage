<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Teacher extends Model
{
    protected $fillable = [
        'user_id', 'teacher_code', 'name', 'email', 'phone', 'gender', 'specialization', 'hire_date', 'status',
    ];

    protected function casts(): array
    {
        return ['hire_date' => 'date:Y-m-d'];
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Courses this teacher is allowed to manage.
     *
     * @return BelongsToMany<Course, $this>
     */
    public function courses(): BelongsToMany
    {
        return $this->belongsToMany(Course::class)->withTimestamps();
    }

    /**
     * Timetable slots this teacher teaches.
     *
     * @return HasMany<ClassSchedule, $this>
     */
    public function schedules(): HasMany
    {
        return $this->hasMany(ClassSchedule::class);
    }

    public static function nextCode(): string
    {
        $last = static::query()->orderByDesc('id')->value('teacher_code');
        $number = $last ? ((int) preg_replace('/\D/', '', $last)) + 1 : 1;

        return 'TCH'.str_pad((string) $number, 4, '0', STR_PAD_LEFT);
    }
}
