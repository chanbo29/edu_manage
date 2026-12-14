export type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: { url: string | null; label: string; active: boolean }[];
};

export type Option = { id: number; label: string };

export type UserLite = {
    id: number;
    name: string;
    email?: string;
    role?: string;
};

export type Student = {
    id: number;
    user_id: number;
    student_code: string;
    gender: string | null;
    date_of_birth: string | null;
    phone: string | null;
    address: string | null;
    guardian_name: string | null;
    guardian_phone: string | null;
    enrollment_date: string | null;
    status: string;
    enrollments_count?: number;
    user: UserLite;
    created_at: string;
};

export type Teacher = {
    id: number;
    teacher_code: string;
    name: string;
    email: string;
    phone: string | null;
    gender: string | null;
    specialization: string | null;
    hire_date: string | null;
    status: string;
    classes_count?: number;
    has_access?: boolean;
    courses_count?: number;
    course_ids?: number[];
    course_names?: string[];
};

export type CourseOption = {
    id: number;
    code: string;
    name: string;
    classes_count: number;
    teachers: string[];
};

export type Course = {
    id: number;
    code: string;
    name: string;
    description: string | null;
    credits: number;
    status: string;
    classes_count?: number;
    teachers?: { id: number; name: string }[];
};

export type ScheduleSlot = {
    id: number;
    day_of_week: number;
    day: string;
    course_id: number;
    course_code: string | null;
    course_name: string | null;
    teacher_id: number | null;
    teacher: string | null;
    start_time: string | null;
    end_time: string | null;
    sessions?: number;
};

export type SchoolClass = {
    id: number;
    name: string;
    room: string | null;
    semester: string;
    academic_year: string;
    capacity: number;
    status: string;
    start_date: string | null;
    weeks: number;
    faculty?: string | null;
    major?: string | null;
    batch?: string | null;
    year_level?: string | null;
    shift?: string | null;
    enrollments_count?: number;
    schedules: ScheduleSlot[];
};

export const DAYS = [
    { value: 1, label: 'Monday', short: 'Mon' },
    { value: 2, label: 'Tuesday', short: 'Tue' },
    { value: 3, label: 'Wednesday', short: 'Wed' },
    { value: 4, label: 'Thursday', short: 'Thu' },
    { value: 5, label: 'Friday', short: 'Fri' },
    { value: 6, label: 'Saturday', short: 'Sat' },
    { value: 7, label: 'Sunday', short: 'Sun' },
] as const;

export type Grade = {
    id: number;
    attendance_score: number;
    assignment_score: number;
    midterm_score: number;
    final_score: number;
    total_score: number;
    letter_grade: string | null;
    remarks: string | null;
};

export type ActivityLog = {
    id: number;
    action: string;
    description: string;
    subject_type: string | null;
    ip_address: string | null;
    created_at: string;
    user: UserLite | null;
};
