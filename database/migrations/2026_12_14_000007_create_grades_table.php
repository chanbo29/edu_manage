<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('grades', function (Blueprint $table) {
            $table->id();
            $table->foreignId('enrollment_id')->unique()->constrained()->cascadeOnDelete();
            $table->decimal('attendance_score', 5, 2)->default(0);   // out of 10
            $table->decimal('assignment_score', 5, 2)->default(0);   // out of 20
            $table->decimal('midterm_score', 5, 2)->default(0);      // out of 30
            $table->decimal('final_score', 5, 2)->default(0);        // out of 40
            $table->decimal('total_score', 5, 2)->default(0);        // out of 100
            $table->string('letter_grade', 2)->nullable()->index();
            $table->string('remarks')->nullable();
            $table->foreignId('graded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('grades');
    }
};
