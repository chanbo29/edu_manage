import { Check, ChevronsUpDown, Search, X } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { cn } from '@/lib/utils';

export type SearchSelectOption = {
    value: string;
    label: string;
    /** Extra text shown under the label and also searched (e.g. course name). */
    hint?: string;
    /** Optional group heading (options with the same group are listed together). */
    group?: string;
};

type Props = {
    options: SearchSelectOption[];
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    searchPlaceholder?: string;
    emptyText?: string;
    /** Shows a clear (×) button and a "none" row, e.g. "Unassigned". */
    clearLabel?: string;
    invalid?: boolean;
    disabled?: boolean;
    className?: string;
    id?: string;
};

/**
 * A select you can type into to filter. No extra dependencies; works inside
 * dialogs (Escape closes the list without closing the dialog).
 */
export function SearchSelect({
    options,
    value,
    onChange,
    placeholder = 'Select…',
    searchPlaceholder = 'Type to search…',
    emptyText = 'No results.',
    clearLabel,
    invalid,
    disabled,
    className,
    id,
}: Props) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [active, setActive] = useState(0);
    const [dropUp, setDropUp] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const listId = useId();

    const selected = options.find((o) => o.value === value);

    const filtered = useMemo(() => {
        const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
        const matches = options.filter((o) => {
            const text = `${o.label} ${o.hint ?? ''}`.toLowerCase();

            return words.every((w) => text.includes(w));
        });

        return clearLabel && !query ? [{ value: '', label: clearLabel }, ...matches] : matches;
    }, [options, query, clearLabel]);

    // Close when clicking outside.
    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent) => {
            if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener('mousedown', onDown);

        return () => document.removeEventListener('mousedown', onDown);
    }, [open]);

    // Keep the highlighted row visible.
    useEffect(() => {
        listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
    }, [active, open]);

    const openList = () => {
        if (disabled) return;
        setQuery('');
        const idx = Math.max(0, (clearLabel ? [{ value: '' }, ...options] : options).findIndex((o) => o.value === value));
        setActive(idx);

        // Open upwards when there isn't room below (inside a dialog or the window).
        const rect = rootRef.current?.getBoundingClientRect();
        const boundary = rootRef.current?.closest('[data-slot="dialog-content"]')?.getBoundingClientRect();
        if (rect) {
            const bottomLimit = Math.min(window.innerHeight, boundary?.bottom ?? window.innerHeight);
            const topLimit = Math.max(0, boundary?.top ?? 0);
            const spaceBelow = bottomLimit - rect.bottom;
            const spaceAbove = rect.top - topLimit;
            setDropUp(spaceBelow < 320 && spaceAbove > spaceBelow);
        }

        setOpen(true);
        requestAnimationFrame(() => inputRef.current?.focus());
    };

    const choose = (v: string) => {
        onChange(v);
        setOpen(false);
    };

    const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, filtered.length - 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const option = filtered[active];
            if (option) choose(option.value);
        } else if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation(); // don't close the surrounding dialog
            setOpen(false);
        } else if (e.key === 'Tab') {
            setOpen(false);
        }
    };

    return (
        <div ref={rootRef} className={cn('relative', className)}>
            <button
                id={id}
                type="button"
                disabled={disabled}
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={listId}
                aria-invalid={invalid || undefined}
                onClick={() => (open ? setOpen(false) : openList())}
                onKeyDown={(e) => {
                    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ' || /^[\w\d]$/.test(e.key))) {
                        e.preventDefault();
                        openList();
                        if (/^[\w\d]$/.test(e.key)) setQuery(e.key);
                    }
                }}
                className={cn(
                    'flex h-10 w-full items-center gap-2 rounded-lg border border-input bg-card px-3 text-left text-sm shadow-xs transition-[color,box-shadow] outline-none',
                    'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50',
                    'aria-invalid:border-destructive',
                    open && 'border-ring ring-[3px] ring-ring/50',
                )}
            >
                <span className={cn('min-w-0 flex-1 truncate', !selected && 'text-muted-foreground')}>
                    {selected ? selected.label : value === '' && clearLabel ? clearLabel : placeholder}
                </span>
                {clearLabel && value !== '' && !disabled ? (
                    <span
                        role="button"
                        tabIndex={-1}
                        aria-label="Clear"
                        onClick={(e) => {
                            e.stopPropagation();
                            onChange('');
                        }}
                        className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                    >
                        <X className="size-3.5" />
                    </span>
                ) : (
                    <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
                )}
            </button>

            {open && (
                <div
                    className={cn(
                        'absolute left-0 z-50 flex w-max max-w-[min(26rem,90vw)] min-w-full overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-xl',
                        dropUp ? 'bottom-full mb-1 flex-col-reverse' : 'top-full mt-1 flex-col',
                    )}
                >
                    <div className={cn('flex items-center gap-2 px-3', dropUp ? 'border-t' : 'border-b')}>
                        <Search className="size-4 shrink-0 text-muted-foreground" />
                        <input
                            ref={inputRef}
                            value={query}
                            onChange={(e) => {
                                setQuery(e.target.value);
                                setActive(0);
                            }}
                            onKeyDown={onKeyDown}
                            placeholder={searchPlaceholder}
                            role="combobox"
                            aria-controls={listId}
                            aria-expanded
                            aria-activedescendant={filtered[active] ? `${listId}-${active}` : undefined}
                            className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                        />
                    </div>
                    <div ref={listRef} id={listId} role="listbox" className="max-h-64 overflow-y-auto p-1">
                        {filtered.length === 0 && (
                            <p className="px-3 py-6 text-center text-sm text-muted-foreground">{emptyText}</p>
                        )}
                        {filtered.map((o, i) => {
                            const heading = o.group && o.group !== filtered[i - 1]?.group ? o.group : null;

                            return (
                                <div key={`${o.value}-${i}`}>
                                    {heading && (
                                        <p className="px-2 pt-2 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                            {heading}
                                        </p>
                                    )}
                                    <div
                                        id={`${listId}-${i}`}
                                        data-index={i}
                                        role="option"
                                        aria-selected={o.value === value}
                                        onMouseEnter={() => setActive(i)}
                                        onMouseDown={(e) => e.preventDefault()}
                                        onClick={() => choose(o.value)}
                                        className={cn(
                                            'flex cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 text-sm',
                                            i === active && 'bg-accent text-accent-foreground',
                                            o.value === '' && 'text-muted-foreground italic',
                                        )}
                                    >
                                        <Check className={cn('mt-0.5 size-4 shrink-0 text-primary', o.value === value ? 'opacity-100' : 'opacity-0')} />
                                        <span className="min-w-0">
                                            <span className="block leading-snug">{o.label}</span>
                                            {o.hint && <span className="block truncate text-xs text-muted-foreground">{o.hint}</span>}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
