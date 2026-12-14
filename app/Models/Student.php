<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

class Student extends Model
{
    protected $fillable = [
        'user_id', 'student_code', 'gender', 'date_of_birth', 'phone', 'address',
        'guardian_name', 'guardian_phone', 'enrollment_date', 'status',
    ];

    protected function casts(): array
    {
        return [
            'date_of_birth' => 'date:Y-m-d',
            'enrollment_date' => 'date:Y-m-d',
        ];
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return HasMany<Enrollment, $this> */
    public function enrollments(): HasMany
    {
        return $this->hasMany(Enrollment::class);
    }

    /** @return BelongsToMany<SchoolClass, $this> */
    public function classes(): BelongsToMany
    {
        return $this->belongsToMany(SchoolClass::class, 'enrollments', 'student_id', 'class_id')
            ->withPivot(['id', 'status', 'enrolled_at'])
            ->withTimestamps();
    }

    /** @return HasManyThrough<Grade, Enrollment, $this> */
    public function grades(): HasManyThrough
    {
        return $this->hasManyThrough(Grade::class, Enrollment::class);
    }

    /** @return HasManyThrough<Attendance, Enrollment, $this> */
    public function attendances(): HasManyThrough
    {
        return $this->hasManyThrough(Attendance::class, Enrollment::class);
    }

    public static function nextCode(): string
    {
        $last = static::query()->orderByDesc('id')->value('student_code');
        $number = $last ? ((int) preg_replace('/\D/', '', $last)) + 1 : 1;

        return 'STU'.str_pad((string) $number, 5, '0', STR_PAD_LEFT);
    }
}
