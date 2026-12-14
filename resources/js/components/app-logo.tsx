import AppLogoIcon from '@/components/app-logo-icon';

export default function AppLogo() {
    return (
        <>
            <div className="flex aspect-square size-10 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-md shadow-black/20">
                <AppLogoIcon className="size-full" />
            </div>
            <div className="ml-1 grid flex-1 text-left">
                <span className="truncate text-[15px] leading-tight font-bold tracking-tight text-white">
                    Western University
                </span>
                <span className="truncate text-[11px] text-sidebar-foreground/60">
                    Student Management
                </span>
            </div>
        </>
    );
}
