<?php

use App\Http\Controllers\Admin\ActivityLogController;
use App\Http\Controllers\Admin\AttendanceController;
use App\Http\Controllers\Admin\ClassController;
use App\Http\Controllers\Admin\CourseController;
use App\Http\Controllers\Admin\EnrollmentController;
use App\Http\Controllers\Admin\GradeController;
use App\Http\Controllers\Admin\LessonChangeController;
use App\Http\Controllers\Admin\StudentController;
use App\Http\Controllers\Admin\TeacherController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\Student\PortalController;
use App\Http\Controllers\Teacher\TeacherPortalController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    // ---------------- Admin ----------------
    Route::middleware('role:admin')->prefix('admin')->name('admin.')->group(function () {
        Route::resource('students', StudentController::class)->except(['create', 'edit']);
        Route::resource('teachers', TeacherController::class)->only(['index', 'store', 'update', 'destroy']);
        Route::resource('courses', CourseController::class)->only(['index', 'store', 'update', 'destroy']);
        Route::resource('classes', ClassController::class)
            ->parameters(['classes' => 'schoolClass'])
            ->except(['create', 'edit']);

        Route::post('classes/{schoolClass}/enrollments', [EnrollmentController::class, 'store'])->name('enrollments.store');
        Route::patch('enrollments/{enrollment}', [EnrollmentController::class, 'update'])->name('enrollments.update');
        Route::delete('enrollments/{enrollment}', [EnrollmentController::class, 'destroy'])->name('enrollments.destroy');

        Route::get('grades', [GradeController::class, 'index'])->name('grades.index');
        Route::put('classes/{schoolClass}/grades', [GradeController::class, 'update'])->name('grades.update');

        Route::get('attendance', [AttendanceController::class, 'index'])->name('attendance.index');
        Route::post('classes/{schoolClass}/attendance', [AttendanceController::class, 'store'])->name('attendance.store');
        Route::post('classes/{schoolClass}/attendance/apply-scores', [AttendanceController::class, 'applyScores'])->name('attendance.apply-scores');
        Route::post('classes/{schoolClass}/lesson-changes', [LessonChangeController::class, 'store'])->name('lesson-changes.store');
        Route::delete('lesson-changes/{lessonChange}', [LessonChangeController::class, 'destroy'])->name('lesson-changes.destroy');

        Route::get('activity-logs', [ActivityLogController::class, 'index'])->name('activity-logs.index');
    });

    // ---------------- Teacher (only their assigned classes) ----------------
    Route::middleware('role:teacher')->prefix('teacher')->name('teacher.')->group(function () {
        Route::get('classes', [TeacherPortalController::class, 'classes'])->name('classes.index');
        Route::get('classes/{schoolClass}', [TeacherPortalController::class, 'show'])->name('classes.show');

        Route::get('grades', [GradeController::class, 'index'])->name('grades.index');
        Route::put('classes/{schoolClass}/grades', [GradeController::class, 'update'])->name('grades.update');

        Route::get('attendance', [AttendanceController::class, 'index'])->name('attendance.index');
        Route::post('classes/{schoolClass}/attendance', [AttendanceController::class, 'store'])->name('attendance.store');
        Route::post('classes/{schoolClass}/attendance/apply-scores', [AttendanceController::class, 'applyScores'])->name('attendance.apply-scores');
        Route::post('classes/{schoolClass}/lesson-changes', [LessonChangeController::class, 'store'])->name('lesson-changes.store');
        Route::delete('lesson-changes/{lessonChange}', [LessonChangeController::class, 'destroy'])->name('lesson-changes.destroy');
    });

    // ---------------- Student ----------------
    Route::middleware('role:student')->prefix('my')->name('my.')->group(function () {
        Route::get('classes', [PortalController::class, 'classes'])->name('classes');
        Route::get('grades', [PortalController::class, 'grades'])->name('grades');
        Route::get('attendance', [PortalController::class, 'attendance'])->name('attendance');
    });
});

require __DIR__.'/settings.php';
