<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Details printed at the top of the Students' Attendance Sheet.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('classes', function (Blueprint $table) {
            $table->string('faculty')->nullable();
            $table->string('major')->nullable();
            $table->string('batch', 30)->nullable();
            $table->string('year_level', 10)->nullable();
            $table->string('shift', 20)->nullable(); // Morning / Afternoon / Evening / Weekend
        });
    }

    public function down(): void
    {
        Schema::table('classes', function (Blueprint $table) {
            $table->dropColumn(['faculty', 'major', 'batch', 'year_level', 'shift']);
        });
    }
};
