<?php

namespace Database\Seeders;

use App\Models\ActivityLog;
use App\Models\Attendance;
use App\Models\Course;
use App\Models\Grade;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;

/**
 * Demo data for EduManage. Does not use Faker, so it also works on
 * production servers installed with `composer install --no-dev`.
 */
class DatabaseSeeder extends Seeder
{

    public function run(): void
    {
        mt_srand(2026);
        $password = Hash::make('password');

        // ---------- Admin ----------
        $admin = User::create([
            'name' => 'System Admin',
            'email' => 'admin@edumanage.test',
            'password' => $password,
            'role' => User::ROLE_ADMIN,
        ]);
        $admin->forceFill(['email_verified_at' => now()])->save();

        // ---------- Teachers ----------
        $teacherData = [
            ['Sok Dara', 'male', 'Software Engineering'],
            ['Chan Sreymom', 'female', 'Mathematics'],
            ['Keo Visal', 'male', 'Computer Networks'],
            ['Lim Sophea', 'female', 'Database Systems'],
            ['Heng Rithy', 'male', 'English Language'],
            ['Pich Malis', 'female', 'Web Development'],
        ];
        // Every teacher gets portal access; the first one is the demo account.
        $teachers = collect($teacherData)->map(function ($t, $i) use ($password) {
            $email = $i === 0 ? 'longsoeng@gmail.com' : strtolower(str_replace(' ', '.', $t[0])).'@edumanage.test';
            $user = User::create([
                'name' => $t[0],
                'email' => $email,
                'password' => $password,
                'role' => User::ROLE_TEACHER,
            ]);
            $user->forceFill(['email_verified_at' => now()])->save();

            return Teacher::create([
            'user_id' => $user->id,
            'teacher_code' => 'TCH'.str_pad((string) ($i + 1), 4, '0', STR_PAD_LEFT),
            'name' => $t[0],
            'email' => $email,
            'phone' => '012 '.mt_rand(100, 999).' '.mt_rand(100, 999),
            'gender' => $t[1],
            'specialization' => $t[2],
            'hire_date' => Carbon::create(2018 + $i % 5, 1 + $i, 10)->toDateString(),
            'status' => 'active',
            ]);
        });

        // ---------- Courses ----------
        $courseData = [
            ['CS101', 'Introduction to Programming', 'Programming fundamentals using Python.', 3, 0],
            ['CS201', 'Data Structures & Algorithms', 'Lists, trees, graphs, sorting and searching.', 3, 0],
            ['MA101', 'Discrete Mathematics', 'Logic, sets, relations, and combinatorics.', 3, 1],
            ['NT201', 'Computer Networks', 'OSI model, TCP/IP, routing and switching.', 3, 2],
            ['DB201', 'Database Systems', 'Relational design, SQL and normalization.', 3, 3],
            ['EN101', 'Academic English', 'Reading, writing and presentation skills.', 2, 4],
            ['WD301', 'Web Development', 'Full-stack web apps with Laravel and React.', 4, 5],
        ];
        $courses = collect($courseData)->map(fn ($c) => Course::create([
            'code' => $c[0], 'name' => $c[1], 'description' => $c[2], 'credits' => $c[3], 'status' => 'active',
        ]));

        // ---------- Course access for teachers ----------
        // Sok Dara (longsoeng@gmail.com) manages CS101 + CS201, etc.
        foreach ($courses as $i => $course) {
            $teachers[$courseData[$i][4]]->courses()->attach($course->id);
        }

        // ---------- Classes (student groups with a weekly timetable) ----------
        // One course per weekday; the teacher is the one assigned to that course.
        $courseByCode = $courses->keyBy('code');
        $teacherForCourse = fn (string $code) => $teachers[$courseData[$courses->search(fn ($c) => $c->code === $code)][4]]->id;
        $timetables = [
            'CS Year 4 – A' => ['Room 204', ['CS101', 'MA101', 'DB201', 'WD301', 'EN101']],
            'CS Year 4 – B' => ['Room 205', ['NT201', 'CS201', 'CS101', 'MA101', 'WD301']],
        ];
        $classes = collect();
        foreach ($timetables as $name => [$room, $codes]) {
            $class = SchoolClass::create([
                'name' => $name,
                'room' => $room,
                'semester' => 'Semester 1',
                'academic_year' => '2026-2027',
                'capacity' => 40,
                'status' => 'open',
            ]);
            foreach ($codes as $day => $code) {
                $class->schedules()->create([
                    'day_of_week' => $day + 1, // Monday..Friday
                    'course_id' => $courseByCode[$code]->id,
                    'teacher_id' => $teacherForCourse($code),
                    'start_time' => '08:00',
                    'end_time' => '11:00',
                ]);
            }
            $classes->push($class->load('schedules'));
        }

        // ---------- Students ----------
        $first = ['Sophal', 'Sreyneang', 'Vannak', 'Bopha', 'Rotha', 'Chantha', 'Piseth', 'Sokunthea', 'Dararith', 'Kanha',
            'Vichea', 'Sreypov', 'Ratanak', 'Leakhena', 'Menghour', 'Sovann', 'Davy', 'Panha', 'Rachana', 'Seyha',
            'Kimheng', 'Sreyleak', 'Chanbo', 'Molika', 'Veasna'];
        $last = ['Chea', 'Sok', 'Kim', 'Ly', 'Heng', 'Chhun', 'Meas', 'Nhem', 'Pov', 'Touch', 'Seng', 'Yim'];

        $students = collect();
        foreach ($first as $i => $firstName) {
            $lastName = $last[$i % count($last)];
            $name = "{$lastName} {$firstName}";
            $email = $i === 0 ? 'chanbochheng4@gmail.com' : strtolower($firstName.'.'.$lastName.$i).'@edumanage.test';

            $user = User::create([
                'name' => $name,
                'email' => $email,
                'password' => $password,
                'role' => User::ROLE_STUDENT,
            ]);
            $user->forceFill(['email_verified_at' => now()])->save();

            $students->push($user->student()->create([
                'student_code' => 'STU'.str_pad((string) ($i + 1), 5, '0', STR_PAD_LEFT),
                'gender' => $i % 2 === 0 ? 'male' : 'female',
                'date_of_birth' => Carbon::create(2003 + $i % 4, 1 + $i % 12, 1 + $i % 27)->toDateString(),
                'phone' => '0'.mt_rand(10, 99).' '.mt_rand(100, 999).' '.mt_rand(100, 999),
                'address' => ['Phnom Penh', 'Siem Reap', 'Battambang', 'Kampong Cham', 'Kandal'][$i % 5],
                'guardian_name' => "{$lastName} ".['Vuthy', 'Sopheap', 'Narin', 'Savorn'][$i % 4],
                'guardian_phone' => '0'.mt_rand(10, 99).' '.mt_rand(100, 999).' '.mt_rand(100, 999),
                'enrollment_date' => '2026-09-01',
                'status' => $i >= 23 ? 'inactive' : 'active',
            ]));
        }

        // ---------- Enrollments, grades, attendance ----------
        // Weekdays of the last 4 weeks (up to today).
        $lessonDates = collect(range(0, 27))
            ->map(fn ($d) => Carbon::parse('2026-11-16')->addDays($d))
            ->filter(fn (Carbon $d) => $d->isWeekday() && $d->lte(now()))
            ->values();

        foreach ($students->where('status', 'active')->values() as $si => $student) {
            $class = $classes[$si % $classes->count()];
            $enrollment = $class->enrollments()->create([
                'student_id' => $student->id,
                'enrolled_at' => '2026-09-01',
                'status' => 'enrolled',
            ]);

            $skill = mt_rand(45, 100) / 100;
            foreach ($class->schedules->unique('course_id') as $slot) {
                $s = max(0.3, min(1, $skill + mt_rand(-10, 10) / 100));
                Grade::create([
                    'enrollment_id' => $enrollment->id,
                    'course_id' => $slot->course_id,
                    'attendance_score' => round(min(10, 6 + $s * 4), 1),
                    'assignment_score' => round(max(0, min(20, 20 * $s + mt_rand(-2, 2))), 1),
                    'midterm_score' => round(max(0, min(30, 30 * $s + mt_rand(-4, 3))), 1),
                    'final_score' => round(max(0, min(40, 40 * $s + mt_rand(-5, 4))), 1),
                    'remarks' => $s > 0.85 ? 'Excellent work' : ($s < 0.55 ? 'Needs improvement' : null),
                    'graded_by' => $admin->id,
                ]);
            }

            foreach ($lessonDates as $date) {
                $slot = $class->schedules->firstWhere('day_of_week', $date->isoWeekday());
                if (! $slot) {
                    continue;
                }
                foreach ([1, 2] as $session) { // Session 1 and Session 2 (after the break)
                    $roll = mt_rand(1, 100);
                    Attendance::create([
                        'enrollment_id' => $enrollment->id,
                        'course_id' => $slot->course_id,
                        'date' => $date->toDateString(),
                        'session' => $session,
                        'status' => $roll <= 80 ? 'present' : ($roll <= 88 ? 'late' : ($roll <= 95 ? 'absent' : 'excused')),
                        'recorded_by' => $admin->id,
                    ]);
                }
            }
        }

        // ---------- Activity log ----------
        foreach ([
            ['seeded', 'Demo data loaded into EduManage'],
            ['created', 'Created '.$courses->count().' courses and '.$classes->count().' classes with weekly timetables'],
            ['created', 'Registered '.$students->count().' students and '.$teachers->count().' teachers'],
        ] as $k => [$action, $description]) {
            ActivityLog::create([
                'user_id' => $admin->id,
                'action' => $action,
                'description' => $description,
                'ip_address' => '127.0.0.1',
                'created_at' => now()->subMinutes(10 - $k),
            ]);
        }
    }
}
