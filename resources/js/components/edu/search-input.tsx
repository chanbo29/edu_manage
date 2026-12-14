import { router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Input } from '@/components/ui/input';

/**
 * Debounced search box that updates the `search` query string parameter.
 */
export function SearchInput({
    url,
    value,
    params = {},
    placeholder = 'Search…',
}: {
    url: string;
    value: string;
    params?: Record<string, string | number | null | undefined>;
    placeholder?: string;
}) {
    const [term, setTerm] = useState(value);
    const first = useRef(true);

    useEffect(() => {
        if (first.current) {
            first.current = false;

            return;
        }

        const timer = setTimeout(() => {
            router.get(
                url,
                { ...params, search: term || undefined },
                { preserveState: true, preserveScroll: true, replace: true },
            );
        }, 350);

        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [term]);

    return (
        <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder={placeholder}
                className="pl-8"
            />
        </div>
    );
}
