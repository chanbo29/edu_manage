<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * When the class term starts and how many weeks it lasts. Used to build the
 * Week 1 … Week N attendance sheet.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('classes', function (Blueprint $table) {
            $table->date('start_date')->nullable();
            $table->unsignedTinyInteger('weeks')->default(15);
        });
    }

    public function down(): void
    {
        Schema::table('classes', function (Blueprint $table) {
            $table->dropColumn(['start_date', 'weeks']);
        });
    }
};
