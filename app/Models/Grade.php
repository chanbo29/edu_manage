<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Grade extends Model
{
    protected $fillable = [
        'enrollment_id', 'course_id', 'attendance_score', 'assignment_score', 'midterm_score',
        'final_score', 'total_score', 'letter_grade', 'remarks', 'graded_by',
    ];

    protected function casts(): array
    {
        return [
            'attendance_score' => 'float',
            'assignment_score' => 'float',
            'midterm_score' => 'float',
            'final_score' => 'float',
            'total_score' => 'float',
        ];
    }

    protected static function booted(): void
    {
        static::saving(function (Grade $grade) {
            $grade->total_score = round(
                $grade->attendance_score + $grade->assignment_score + $grade->midterm_score + $grade->final_score,
                2,
            );
            $grade->letter_grade = self::letterFor($grade->total_score);
        });
    }

    public static function letterFor(float $total): string
    {
        return match (true) {
            $total >= 85 => 'A',
            $total >= 80 => 'B+',
            $total >= 70 => 'B',
            $total >= 65 => 'C+',
            $total >= 50 => 'C',
            $total >= 45 => 'D',
            default => 'F',
        };
    }

    public static function pointsFor(?string $letter): float
    {
        return match ($letter) {
            'A' => 4.0,
            'B+' => 3.5,
            'B' => 3.0,
            'C+' => 2.5,
            'C' => 2.0,
            'D' => 1.0,
            default => 0.0,
        };
    }

    /** @return BelongsTo<Enrollment, $this> */
    public function enrollment(): BelongsTo
    {
        return $this->belongsTo(Enrollment::class);
    }

    /** @return BelongsTo<Course, $this> */
    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    /** @return BelongsTo<User, $this> */
    public function grader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'graded_by');
    }
}
