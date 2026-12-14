import { Link, usePage } from '@inertiajs/react';
import {
    BookOpen,
    CalendarCheck,
    ClipboardList,
    GraduationCap,
    History,
    LayoutGrid,
    School,
    UserRound,
    Users,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import type { NavItem } from '@/types';

const adminNav: NavItem[] = [
    { title: 'Dashboard', href: '/dashboard', icon: LayoutGrid },
    { title: 'Students', href: '/admin/students', icon: Users },
    { title: 'Teachers', href: '/admin/teachers', icon: UserRound },
    { title: 'Courses', href: '/admin/courses', icon: BookOpen },
    { title: 'Classes', href: '/admin/classes', icon: School },
    { title: 'Grades', href: '/admin/grades', icon: GraduationCap },
    { title: 'Attendance', href: '/admin/attendance', icon: CalendarCheck },
    { title: 'Activity Logs', href: '/admin/activity-logs', icon: History },
];

const teacherNav: NavItem[] = [
    { title: 'Dashboard', href: '/dashboard', icon: LayoutGrid },
    { title: 'My Classes', href: '/teacher/classes', icon: School },
    { title: 'Attendance', href: '/teacher/attendance', icon: CalendarCheck },
    { title: 'Grades', href: '/teacher/grades', icon: GraduationCap },
];

const studentNav: NavItem[] = [
    { title: 'Dashboard', href: '/dashboard', icon: LayoutGrid },
    { title: 'My Timetable', href: '/my/classes', icon: School },
    { title: 'My Grades', href: '/my/grades', icon: GraduationCap },
    { title: 'My Attendance', href: '/my/attendance', icon: ClipboardList },
];

export function AppSidebar() {
    const { auth } = usePage().props;
    const role = auth.user.role;
    const nav =
        role === 'admin'
            ? adminNav
            : role === 'teacher'
              ? teacherNav
              : studentNav;
    const navLabel =
        role === 'admin'
            ? 'Administration'
            : role === 'teacher'
              ? 'Teacher Portal'
              : 'Student Portal';

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader className="px-3 pt-4 pb-5">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            size="lg"
                            asChild
                            className="hover:bg-transparent active:bg-transparent"
                        >
                            <Link href="/dashboard" prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain label={navLabel} items={nav} />
            </SidebarContent>

            <SidebarFooter className="gap-3 p-3">
                <div className="rounded-2xl bg-sidebar-accent/60 p-4 ring-1 ring-white/5 group-data-[collapsible=icon]:hidden">
                    <p className="text-[11px] font-semibold tracking-wider text-sidebar-foreground/50 uppercase">
                        Academic year
                    </p>
                    <p className="mt-1 text-sm font-bold text-white">
                        2026 – 2027
                    </p>
                    <p className="text-xs text-sidebar-foreground/60">
                        Semester 1 in progress
                    </p>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div className="h-full w-[72%] rounded-full bg-sidebar-primary" />
                    </div>
                </div>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
