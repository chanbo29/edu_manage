<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('classes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('course_id')->constrained()->cascadeOnDelete();
            $table->foreignId('teacher_id')->nullable()->constrained()->nullOnDelete();
            $table->string('name', 50);
            $table->string('room', 50)->nullable();
            $table->string('schedule')->nullable();
            $table->string('semester', 20);
            $table->string('academic_year', 20);
            $table->unsignedSmallInteger('capacity')->default(30);
            $table->string('status', 20)->default('open')->index();
            $table->timestamps();

            $table->unique(['course_id', 'name', 'semester', 'academic_year']);
            $table->index(['academic_year', 'semester']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('classes');
    }
};
