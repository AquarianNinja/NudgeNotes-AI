import * as React from 'react';
import { cn } from '@/lib/cn';

/**
 * Plain <a> styled like the UI-kit buttons, for API targets (OAuth redirects, .ics downloads) that
 * must be full-page navigations rather than client-side route transitions.
 */
const VARIANTS = {
  primary: 'bg-action text-on-action hover:opacity-90',
  secondary: 'bg-surface text-fg border border-divider hover:bg-surface-2',
  ghost: 'text-fg hover:bg-surface-2',
} as const;

export function AnchorButton({
  href,
  children,
  icon,
  variant = 'secondary',
  size = 'md',
  className,
  ...rest
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; icon?: React.ReactNode; variant?: keyof typeof VARIANTS; size?: 'sm' | 'md' }) {
  return (
    <a
      href={href}
      className={cn(
        'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-colors duration-200',
        size === 'sm' ? 'h-9 px-3.5 text-[13px]' : 'h-11 px-5 text-sm',
        VARIANTS[variant],
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </a>
  );
}
