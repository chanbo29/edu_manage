import { cn } from '@/lib/utils';

/** Western University crest. */
export default function AppLogoIcon({ className }: { className?: string }) {
    return (
        <img
            src="/images/wu-crest.webp"
            alt="Western University crest"
            className={cn('object-contain', className)}
            draggable={false}
        />
    );
}
