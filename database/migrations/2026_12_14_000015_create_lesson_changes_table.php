<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Exceptions to a class timetable, set by the teacher or admin:
 *   holiday – a normal lesson date of the course is cancelled
 *   makeup  – an extra lesson date for the course (make-up class)
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lesson_changes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('class_id')->constrained('classes')->cascadeOnDelete();
            $table->foreignId('course_id')->constrained()->cascadeOnDelete();
            $table->date('date');
            $table->string('type', 10); // holiday | makeup
            $table->unsignedTinyInteger('sessions')->default(2); // make-up: S1 only or S1 + S2
            $table->string('start_time', 5)->nullable();
            $table->string('end_time', 5)->nullable();
            $table->string('note')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['class_id', 'course_id', 'date']);
            $table->index(['class_id', 'date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lesson_changes');
    }
};
