# Western University – Student Management System (EduManage)

Laravel 13 · Inertia.js 3 · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui · Lucide · SQLite · Vite

Built on the official **Laravel React Starter Kit** (login, password reset, 2FA, passkeys).
Self-registration is disabled — every account is created by an admin (students, teachers) or by seeders.

## Roles

| Role        | What they can do                                                                                                                                                                               |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Admin**   | Dashboard with stats · Students CRUD (creates login accounts) · Teachers CRUD · Courses CRUD · Classes/timetables CRUD · Enroll/remove students · Gradebook · Attendance sheet · Activity logs |
| **Teacher** | Portal scoped to their own assigned courses · Attendance sheet · Gradebook for their classes                                                                                                   |
| **Student** | Personal dashboard (GPA, credits, attendance %) · My Classes · My Grades · My Attendance · Profile & security settings                                                                         |

Admin pages are protected by the `role:admin` middleware (`app/Http/Middleware/EnsureRole.php`).

## Demo accounts (after seeding)

| Role    | Email                     | Password   |
| ------- | ------------------------- | ---------- |
| Admin   | `admin@edumanage.test`    | `password` |
| Teacher | `longsoeng@gmail.com`     | `password` |
| Student | `chanbochheng4@gmail.com` | `password` |

The seeder also creates 6 teachers, 7 courses, classes with weekly timetables, 25 students, enrollments, grades and attendance.

## Database (SQLite only)

Configured via `.env` (`DB_CONNECTION=sqlite`). Foreign keys are enabled.

| Table           | Purpose                                  | Key relations                                                                                              |
| --------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `users`         | Login accounts, `role` = admin / student | —                                                                                                          |
| `students`      | Student profile                          | `user_id → users` (cascade), unique `student_code`                                                         |
| `teachers`      | Teaching staff                           | unique `teacher_code`, `email`                                                                             |
| `courses`       | Subjects                                 | unique `code`                                                                                              |
| `classes`       | A section of a course in a term          | `course_id → courses` (cascade), `teacher_id → teachers` (set null), unique (course, name, semester, year) |
| `enrollments`   | Student ↔ class                          | `student_id`, `class_id` (cascade), unique (student, class)                                                |
| `grades`        | One per enrollment                       | `enrollment_id` (cascade, unique), `graded_by → users`                                                     |
| `attendances`   | One per enrollment per day               | `enrollment_id` (cascade), unique (enrollment, date)                                                       |
| `activity_logs` | Audit trail                              | `user_id → users` (set null)                                                                               |

Grading: Attendance /10 + Assignment /20 + Midterm /30 + Final /40 = Total /100.
Letter grades: A ≥ 85, B+ ≥ 80, B ≥ 70, C+ ≥ 65, C ≥ 50, D ≥ 45, F < 45. GPA is credit-weighted on a 4.0 scale.

## Run locally on Windows

Requirements: PHP 8.3+ with `pdo_sqlite`/`sqlite3` enabled, Composer, Node.js 22+.
(Laravel Herd includes all of this out of the box.)

```powershell
cd C:\Users\chanb\OneDrive\Desktop\edu_manage

composer install
copy .env.example .env
php artisan key:generate

type nul > database\database.sqlite
```

```powershell
php artisan migrate --seed
npm install
npm run build

php artisan serve
```

Open http://127.0.0.1:8000. For live-reload during development, run `composer run dev` instead of `serve`.

Reset all data: `php artisan migrate:fresh --seed`

If `composer install` or `migrate` says _could not find driver_, open your `php.ini` and remove the
`;` in front of `extension=pdo_sqlite` and `extension=sqlite3`.

## Deploy

See **[DEPLOY.md](DEPLOY.md)** for the Ubuntu VPS + aaPanel + Nginx guide.
