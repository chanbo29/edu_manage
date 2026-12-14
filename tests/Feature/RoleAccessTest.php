<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RoleAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_students_cannot_open_admin_pages(): void
    {
        $student = User::factory()->create(['role' => User::ROLE_STUDENT]);

        $this->actingAs($student)->get('/admin/students')->assertForbidden();
        $this->actingAs($student)->get('/my/grades')->assertOk();
    }

    public function test_admins_can_open_admin_pages(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);

        foreach (['/admin/students', '/admin/teachers', '/admin/courses', '/admin/classes', '/admin/grades', '/admin/attendance', '/admin/activity-logs'] as $url) {
            $this->actingAs($admin)->get($url)->assertOk();
        }

        $this->actingAs($admin)->get('/my/grades')->assertForbidden();
    }

    public function test_seeded_database_works(): void
    {
        $this->seed();

        $admin = User::where('email', 'admin@edumanage.test')->firstOrFail();
        $this->actingAs($admin)->get('/dashboard')->assertOk();

        $student = User::where('email', 'chanbochheng4@gmail.com')->firstOrFail();
        $this->actingAs($student)->get('/dashboard')->assertOk();
        $this->actingAs($student)->get('/my/classes')->assertOk();
    }

    public function test_teachers_only_see_and_edit_their_own_classes(): void
    {
        $this->seed();

        $teacherUser = User::where('email', 'longsoeng@gmail.com')->firstOrFail();
        $teacher = $teacherUser->teacher;
        $courseIds = $teacher->courses()->pluck('courses.id');
        $this->assertNotEmpty($courseIds);

        $own = \App\Models\SchoolClass::whereHas('schedules', fn ($q) => $q->whereIn('course_id', $courseIds))->firstOrFail();

        // A class whose timetable has none of this teacher's courses
        $otherCourse = \App\Models\Course::whereNotIn('id', $courseIds)->firstOrFail();
        $other = \App\Models\SchoolClass::create([
            'name' => 'Other Group', 'semester' => 'Semester 1', 'academic_year' => '2026-2027', 'capacity' => 30, 'status' => 'open',
        ]);
        $other->schedules()->create(['day_of_week' => 1, 'course_id' => $otherCourse->id]);

        $this->actingAs($teacherUser)->get('/dashboard')->assertOk();
        $this->actingAs($teacherUser)->get('/teacher/classes')->assertOk();
        $this->actingAs($teacherUser)->get("/teacher/classes/{$own->id}")->assertOk();
        $this->actingAs($teacherUser)->get("/teacher/classes/{$other->id}")->assertForbidden();
        $this->actingAs($teacherUser)->get('/teacher/grades')->assertOk();
        $this->actingAs($teacherUser)->get('/teacher/attendance')->assertOk();

        // Cannot save grades/attendance for a class they don't teach
        $this->actingAs($teacherUser)
            ->put("/teacher/classes/{$other->id}/grades", ['course_id' => $otherCourse->id, 'grades' => []])
            ->assertForbidden();
        $this->actingAs($teacherUser)
            ->post("/teacher/classes/{$other->id}/attendance", ['date' => '2026-12-07', 'records' => []]) // a Monday
            ->assertForbidden();

        // Inside their own class they also cannot grade a course that isn't theirs
        $foreignCourseInOwn = $own->schedules()->whereNotIn('course_id', $courseIds)->value('course_id');
        if ($foreignCourseInOwn) {
            $this->actingAs($teacherUser)
                ->put("/teacher/classes/{$own->id}/grades", ['course_id' => $foreignCourseInOwn, 'grades' => []])
                ->assertForbidden();
        }

        // No admin pages
        $this->actingAs($teacherUser)->get('/admin/students')->assertForbidden();
    }

    public function test_admin_can_grant_access_and_assign_classes(): void
    {
        $this->seed();
        $admin = User::where('email', 'admin@edumanage.test')->firstOrFail();
        $courseIds = \App\Models\Course::limit(2)->pluck('id')->all();

        $this->actingAs($admin)->post('/admin/teachers', [
            'teacher_code' => 'TCH9999',
            'name' => 'New Teacher',
            'email' => 'new.teacher@edumanage.test',
            'status' => 'active',
            'portal_access' => true,
            'password' => 'password123',
            'course_ids' => $courseIds,
        ])->assertSessionHasNoErrors();

        $teacher = \App\Models\Teacher::where('teacher_code', 'TCH9999')->firstOrFail();
        $this->assertNotNull($teacher->user_id);
        $this->assertSame('teacher', $teacher->user->role);
        $this->assertEqualsCanonicalizing($courseIds, $teacher->courses()->pluck('courses.id')->all());

        // The new teacher can open a class from an assigned course
        $classId = \App\Models\SchoolClass::whereHas('schedules', fn ($q) => $q->whereIn('course_id', $courseIds))->value('id');
        $this->actingAs($teacher->user)->get("/teacher/classes/{$classId}")->assertOk();
    }

    public function test_admin_creates_class_with_timetable_and_saves_grades_per_course(): void
    {
        $this->seed();
        $admin = User::where('email', 'admin@edumanage.test')->firstOrFail();
        [$c1, $c2] = \App\Models\Course::limit(2)->get()->all();
        $teacherId = \App\Models\Teacher::value('id');

        $this->actingAs($admin)->post('/admin/classes', [
            'name' => 'Test Group',
            'room' => 'R1',
            'semester' => 'Semester 1',
            'academic_year' => '2026-2027',
            'capacity' => 30,
            'status' => 'open',
            'schedules' => [
                ['day_of_week' => 1, 'course_id' => $c1->id, 'teacher_id' => $teacherId, 'start_time' => '08:00', 'end_time' => '10:00'],
                ['day_of_week' => 2, 'course_id' => $c2->id, 'teacher_id' => null, 'start_time' => '', 'end_time' => ''],
            ],
        ])->assertSessionHasNoErrors();

        $class = \App\Models\SchoolClass::where('name', 'Test Group')->firstOrFail();
        $this->assertSame(2, $class->schedules()->count());

        // Same day twice is rejected (one course per day)
        $this->actingAs($admin)->post('/admin/classes', [
            'name' => 'Bad Group', 'semester' => 'Semester 1', 'academic_year' => '2026-2027', 'capacity' => 30, 'status' => 'open',
            'schedules' => [
                ['day_of_week' => 3, 'course_id' => $c1->id],
                ['day_of_week' => 3, 'course_id' => $c2->id],
            ],
        ])->assertSessionHasErrors('schedules.1.day_of_week');

        $studentId = \App\Models\Student::where('status', 'active')->value('id');
        $this->actingAs($admin)->post("/admin/classes/{$class->id}/enrollments", ['student_ids' => [$studentId]])->assertSessionHasNoErrors();
        $enrollmentId = $class->enrollments()->value('id');

        $this->actingAs($admin)->put("/admin/classes/{$class->id}/grades", [
            'course_id' => $c2->id,
            'grades' => [[
                'enrollment_id' => $enrollmentId, 'attendance_score' => 9, 'assignment_score' => 18,
                'midterm_score' => 25, 'final_score' => 35, 'remarks' => '',
            ]],
        ])->assertSessionHasNoErrors();

        $grade = \App\Models\Grade::where('enrollment_id', $enrollmentId)->where('course_id', $c2->id)->firstOrFail();
        $this->assertEquals(87, $grade->total_score);
        $this->assertSame('A', $grade->letter_grade);

        // Attendance on a Monday is stored against the Monday course, twice = update not duplicate
        foreach (['present', 'late'] as $status) {
            $this->actingAs($admin)->post("/admin/classes/{$class->id}/attendance", [
                'date' => '2026-12-07',
                'records' => [['enrollment_id' => $enrollmentId, 'status' => $status, 'remarks' => '']],
            ])->assertSessionHasNoErrors();
        }
        $this->assertSame(1, \App\Models\Attendance::where('enrollment_id', $enrollmentId)->count());

        // Auto-save (JSON) returns the updated summary for the day
        $this->actingAs($admin)->postJson("/admin/classes/{$class->id}/attendance", [
            'date' => '2026-12-07',
            'records' => [['enrollment_id' => $enrollmentId, 'status' => 'absent', 'remarks' => 'sick']],
        ])->assertOk()->assertJsonPath('saved', 1);
        $this->assertSame('absent', \App\Models\Attendance::where('enrollment_id', $enrollmentId)->value('status'));

        // Clearing a cell (status null) deletes the record
        $this->actingAs($admin)->postJson("/admin/classes/{$class->id}/attendance", [
            'date' => '2026-12-07',
            'records' => [['enrollment_id' => $enrollmentId, 'status' => null]],
        ])->assertOk();
        $this->assertSame(0, \App\Models\Attendance::where('enrollment_id', $enrollmentId)->count());
        $this->assertSame($c1->id, (int) \App\Models\Attendance::where('enrollment_id', $enrollmentId)->value('course_id'));
    }

    public function test_student_can_only_be_in_one_class_per_semester(): void
    {
        $this->seed();
        $admin = User::where('email', 'admin@edumanage.test')->firstOrFail();
        $course = \App\Models\Course::firstOrFail();

        $make = function (string $name) use ($course) {
            $c = \App\Models\SchoolClass::create(['name' => $name, 'semester' => 'Semester 1', 'academic_year' => '2026-2027', 'capacity' => 50, 'status' => 'open']);
            $c->schedules()->create(['day_of_week' => 1, 'course_id' => $course->id]);

            return $c;
        };
        $classA = $make('Group A');
        $classB = $make('Group B');

        // Seeded active students are already in a class this semester → hidden
        $enrolled = \App\Models\Enrollment::where('status', 'enrolled')->value('student_id');
        $this->actingAs($admin)->get("/admin/classes/{$classA->id}")
            ->assertInertia(fn ($page) => $page
                ->where('availableStudents', fn ($list) => collect($list)->doesntContain('id', $enrolled))
                ->where('inOtherClasses', fn ($n) => $n > 0));

        // A free student can join A, but then not B
        $free = \App\Models\Student::create([
            'user_id' => User::create(['name' => 'Free One', 'email' => 'free@x.test', 'password' => 'password'])->id,
            'student_code' => 'STU99999', 'status' => 'active',
        ]);
        $this->actingAs($admin)->post("/admin/classes/{$classA->id}/enrollments", ['student_ids' => [$free->id]]);
        $this->assertTrue($classA->enrollments()->where('student_id', $free->id)->exists());

        $this->actingAs($admin)->post("/admin/classes/{$classB->id}/enrollments", ['student_ids' => [$free->id]]);
        $this->assertFalse($classB->enrollments()->where('student_id', $free->id)->exists());
    }

    public function test_attendance_sheet_scores_like_the_excel_register(): void
    {
        $this->seed();
        $admin = User::where('email', 'admin@edumanage.test')->firstOrFail();
        $course = \App\Models\Course::firstOrFail();

        // Class starting Monday 2026-11-02, course on Mon + Wed, 4 weeks
        $class = \App\Models\SchoolClass::create([
            'name' => 'Sheet Group', 'semester' => 'Semester 2', 'academic_year' => '2026-2027',
            'capacity' => 10, 'status' => 'open', 'start_date' => '2026-11-02', 'weeks' => 4,
        ]);
        $class->schedules()->create(['day_of_week' => 1, 'course_id' => $course->id, 'sessions' => 2]);
        $class->schedules()->create(['day_of_week' => 3, 'course_id' => $course->id, 'sessions' => 1]);

        $students = \App\Models\Student::limit(2)->get();
        foreach ($students as $s) {
            $class->enrollments()->create(['student_id' => $s->id, 'enrolled_at' => '2026-11-01', 'status' => 'enrolled']);
        }
        [$e1, $e2] = $class->enrollments()->orderBy('id')->pluck('id')->all();

        // Mon has Session 1 + 2, Wed has 1 session → 3 cells/week, 12 in 4 weeks.
        // Held: Mon 02/11 S1+S2, Wed 04/11, Mon 09/11 S1 = 4 sessions.
        //   e1 = P, P, E, U  → (2+1)/4 = 7.5      e2 = P on Mon 02/11 S1 only → 2.5
        $post = fn ($date, $records) => $this->actingAs($admin)
            ->postJson("/admin/classes/{$class->id}/attendance", ['date' => $date, 'records' => $records])->assertOk();
        $post('2026-11-02', [
            ['enrollment_id' => $e1, 'session' => 1, 'status' => 'present'],
            ['enrollment_id' => $e1, 'session' => 2, 'status' => 'present'],
            ['enrollment_id' => $e2, 'session' => 1, 'status' => 'present'],
        ]);
        $post('2026-11-04', [['enrollment_id' => $e1, 'session' => 1, 'status' => 'excused']]);
        $post('2026-11-04', [['enrollment_id' => $e1, 'session' => 2, 'status' => 'present']]); // ignored: Wed has 1 session
        $post('2026-11-09', [['enrollment_id' => $e1, 'session' => 1, 'status' => 'absent']]);

        $this->assertSame(2, \App\Models\Attendance::where('enrollment_id', $e1)->whereDate('date', '2026-11-02')->count());

        $this->actingAs($admin)->get("/admin/attendance?class_id={$class->id}&course_id={$course->id}")
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('sessions', 12)
                ->where('sessions.0.key', '2026-11-02#1')
                ->where('sessions.1.key', '2026-11-02#2')
                ->where('sessions.2.key', '2026-11-04#1')
                ->where('sessions.3.week', 2)
                ->where('students', fn ($rows) => collect($rows)->firstWhere('enrollment_id', $e1)['score'] == 7.5
                    && collect($rows)->firstWhere('enrollment_id', $e2)['score'] == 2.5));

        // Copy to gradebook
        $this->actingAs($admin)->post("/admin/classes/{$class->id}/attendance/apply-scores", ['course_id' => $course->id])
            ->assertSessionHasNoErrors();
        $this->assertEquals(7.5, \App\Models\Grade::where('enrollment_id', $e1)->where('course_id', $course->id)->value('attendance_score'));
    }

    public function test_teacher_marks_holiday_and_adds_makeup_class(): void
    {
        $this->seed();
        $teacherUser = User::where('email', 'longsoeng@gmail.com')->firstOrFail();
        $teacher = $teacherUser->teacher;
        $course = $teacher->courses()->firstOrFail();
        $other = \App\Models\Course::whereNotIn('id', $teacher->courses()->pluck('courses.id'))->firstOrFail();

        // Mon (S1+S2) = teacher's course, Tue = another course. Term starts Mon 2026-11-02, 2 weeks.
        $class = \App\Models\SchoolClass::create([
            'name' => 'Holiday Group', 'semester' => 'Summer', 'academic_year' => '2026-2027',
            'capacity' => 10, 'status' => 'open', 'start_date' => '2026-11-02', 'weeks' => 2,
        ]);
        $class->schedules()->create(['day_of_week' => 1, 'course_id' => $course->id, 'sessions' => 2]);
        $class->schedules()->create(['day_of_week' => 2, 'course_id' => $other->id, 'sessions' => 2]);
        $student = \App\Models\Student::firstOrFail();
        $enrollmentId = $class->enrollments()->create(['student_id' => $student->id, 'enrolled_at' => '2026-11-01'])->id;

        $add = fn (array $data) => $this->actingAs($teacherUser)->post("/teacher/classes/{$class->id}/lesson-changes", $data + ['course_id' => $course->id]);

        // Holiday on Mon 09/11 — ok. On Tuesday (not this course's day) — rejected.
        $add(['type' => 'holiday', 'date' => '2026-11-09', 'note' => 'Water Festival'])->assertSessionHasNoErrors();
        $add(['type' => 'holiday', 'date' => '2026-11-10'])->assertSessionHasErrors('date');

        // Make-up on Tuesday (has another course) — rejected. On Thu 12/11, one session — ok.
        $add(['type' => 'makeup', 'date' => '2026-11-10'])->assertSessionHasErrors('date');
        $add(['type' => 'makeup', 'date' => '2026-11-12', 'sessions' => 1])->assertSessionHasNoErrors();

        // Teacher cannot change a course that isn't theirs
        $this->actingAs($teacherUser)->post("/teacher/classes/{$class->id}/lesson-changes", [
            'course_id' => $other->id, 'type' => 'holiday', 'date' => '2026-11-03',
        ])->assertForbidden();

        // Sheet: Mon 02/11 S1,S2 · Mon 09/11 S1,S2 (holiday) · Thu 12/11 S1 (make-up)
        $this->actingAs($teacherUser)->get("/teacher/attendance?class_id={$class->id}&course_id={$course->id}")
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('sessions', 5)
                ->where('sessions.2.holiday', true)
                ->where('sessions.4.makeup', true)
                ->where('sessions.4.week', 2)
                ->has('changes', 2));

        $post = fn ($date, $session = 1) => $this->actingAs($teacherUser)->postJson(
            "/teacher/classes/{$class->id}/attendance",
            ['date' => $date, 'records' => [['enrollment_id' => $enrollmentId, 'session' => $session, 'status' => 'present']]],
        );
        $post('2026-11-09')->assertStatus(422);      // holiday
        $post('2026-11-12')->assertOk();             // make-up
        $this->assertSame($course->id, (int) \App\Models\Attendance::where('enrollment_id', $enrollmentId)->value('course_id'));

        // Make-up with attendance can't be removed; holiday can
        $makeup = \App\Models\LessonChange::where('type', 'makeup')->firstOrFail();
        $this->actingAs($teacherUser)->delete("/teacher/lesson-changes/{$makeup->id}");
        $this->assertDatabaseHas('lesson_changes', ['id' => $makeup->id]);
        $holiday = \App\Models\LessonChange::where('type', 'holiday')->firstOrFail();
        $this->actingAs($teacherUser)->delete("/teacher/lesson-changes/{$holiday->id}");
        $this->assertDatabaseMissing('lesson_changes', ['id' => $holiday->id]);
    }
}
