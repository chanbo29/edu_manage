<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * A lesson day can be split into Session 1 and Session 2 (before / after the
 * break). Attendance is recorded per session.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('class_schedules', function (Blueprint $table) {
            $table->unsignedTinyInteger('sessions')->default(2); // 1 or 2 per lesson day
        });

        Schema::table('attendances', function (Blueprint $table) {
            $table->unsignedTinyInteger('session')->default(1);
        });

        Schema::table('attendances', function (Blueprint $table) {
            $table->dropUnique(['enrollment_id', 'date']);
            $table->unique(['enrollment_id', 'date', 'session']);
        });
    }

    public function down(): void
    {
        Schema::table('attendances', function (Blueprint $table) {
            $table->dropUnique(['enrollment_id', 'date', 'session']);
            $table->unique(['enrollment_id', 'date']);
        });

        Schema::table('attendances', function (Blueprint $table) {
            $table->dropColumn('session');
        });

        Schema::table('class_schedules', function (Blueprint $table) {
            $table->dropColumn('sessions');
        });
    }
};
