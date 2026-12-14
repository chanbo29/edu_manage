<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * A class is now a GROUP of students (e.g. "CS Year 4 – A") with a weekly
 * timetable. Each day of the week has exactly one course and one teacher.
 *
 *   classes          – the group (name, room, term, capacity)
 *   class_schedules  – timetable rows: class + day_of_week + course + teacher
 *   grades           – one row per enrollment PER COURSE
 *   attendances      – one row per enrollment per day (+ which course was taught)
 *
 * The old tables are rebuilt, so this migration refuses to run when classes,
 * grades or attendance already contain data (students/users are untouched).
 */
return new class extends Migration
{
    public function up(): void
    {
        foreach (['classes', 'grades', 'attendances', 'enrollments'] as $table) {
            if (DB::table($table)->exists()) {
                throw new RuntimeException(
                    "Table [{$table}] is not empty. Back up and clear classes, enrollments, grades and attendance before running this migration."
                );
            }
        }

        Schema::disableForeignKeyConstraints();

        Schema::dropIfExists('attendances');
        Schema::dropIfExists('grades');
        Schema::dropIfExists('enrollments');
        Schema::dropIfExists('classes');

        Schema::create('classes', function (Blueprint $table) {
            $table->id();
            $table->string('name', 80);
            $table->string('room', 50)->nullable();
            $table->string('semester', 20);
            $table->string('academic_year', 20);
            $table->unsignedSmallInteger('capacity')->default(40);
            $table->string('status', 20)->default('open')->index();
            $table->timestamps();

            $table->unique(['name', 'semester', 'academic_year']);
            $table->index(['academic_year', 'semester']);
        });

        Schema::create('class_schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('class_id')->constrained('classes')->cascadeOnDelete();
            $table->unsignedTinyInteger('day_of_week'); // 1 = Monday … 7 = Sunday
            $table->foreignId('course_id')->constrained()->cascadeOnDelete();
            $table->foreignId('teacher_id')->nullable()->constrained()->nullOnDelete();
            $table->string('start_time', 5)->nullable(); // "08:00"
            $table->string('end_time', 5)->nullable();
            $table->timestamps();

            $table->unique(['class_id', 'day_of_week']); // one course per day
            $table->index('course_id');
            $table->index('teacher_id');
        });

        Schema::create('enrollments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained()->cascadeOnDelete();
            $table->foreignId('class_id')->constrained('classes')->cascadeOnDelete();
            $table->date('enrolled_at');
            $table->string('status', 20)->default('enrolled')->index();
            $table->timestamps();

            $table->unique(['student_id', 'class_id']);
        });

        Schema::create('grades', function (Blueprint $table) {
            $table->id();
            $table->foreignId('enrollment_id')->constrained()->cascadeOnDelete();
            $table->foreignId('course_id')->constrained()->cascadeOnDelete();
            $table->decimal('attendance_score', 5, 2)->default(0);   // /10
            $table->decimal('assignment_score', 5, 2)->default(0);   // /20
            $table->decimal('midterm_score', 5, 2)->default(0);      // /30
            $table->decimal('final_score', 5, 2)->default(0);        // /40
            $table->decimal('total_score', 5, 2)->default(0);        // /100
            $table->string('letter_grade', 2)->nullable()->index();
            $table->string('remarks')->nullable();
            $table->foreignId('graded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['enrollment_id', 'course_id']);
        });

        Schema::create('attendances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('enrollment_id')->constrained()->cascadeOnDelete();
            $table->foreignId('course_id')->nullable()->constrained()->nullOnDelete();
            $table->date('date');
            $table->string('status', 20)->default('present'); // present, absent, late, excused
            $table->string('remarks')->nullable();
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['enrollment_id', 'date']);
            $table->index(['date', 'status']);
            $table->index('course_id');
        });

        Schema::enableForeignKeyConstraints();
    }

    public function down(): void
    {
        Schema::disableForeignKeyConstraints();
        Schema::dropIfExists('class_schedules');
        Schema::enableForeignKeyConstraints();
        // The previous single-course structure is not restored automatically.
    }
};
