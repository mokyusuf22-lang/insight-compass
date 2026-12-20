import { cn } from '@/lib/utils';

/** The Be:More mark: the chamfered square with a "b", drawn as shapes so it never depends on fonts. Same as /favicon.svg. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('h-8 w-8 shrink-0', className)} aria-hidden="true" focusable="false">
      <path d="M9 0h14l9 9v14l-9 9H9l-9-9V9z" fill="#A8420F" />
      <rect x="9" y="6.5" width="4" height="19" rx="1.2" fill="#fff" />
      <circle cx="17.6" cy="19.3" r="5.1" fill="none" stroke="#fff" strokeWidth="3.8" />
    </svg>
  );
}

/** Mark + "Be:More" wordmark. `light` for dark backgrounds. */
export function BrandLogo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <BrandMark />
      <span className={cn('font-serif text-xl font-bold leading-none tracking-tight', light ? 'text-white' : 'text-bm-ink')}>
        Be<span className={light ? 'text-bm-orange-pale' : 'text-bm-orange'}>:</span>More
      </span>
    </span>
  );
}
