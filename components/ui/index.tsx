'use client';

/**
 * Design-system primitives (CS-21, T-14.1). Tokens only — no hard-coded colours.
 * Touch targets ≥ 44px for primary controls; focus rings from :focus-visible; reduced-motion aware.
 */
import * as React from 'react';
import Link from 'next/link';
import { Loader2, X, Info, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { cn } from '@/lib/cn';
import { stateLabel, type MachineName, type Tone } from '@/lib/states';

// ───────────────────────── Buttons ─────────────────────────
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent' | 'recording';
type ButtonSize = 'sm' | 'md' | 'lg';

const buttonBase =
  'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed select-none whitespace-nowrap';
const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-action text-on-action hover:opacity-90',
  secondary: 'bg-surface text-fg border border-divider hover:bg-surface-2',
  ghost: 'text-fg hover:bg-surface-2',
  danger: 'bg-danger text-white hover:opacity-90',
  accent: 'bg-accent text-on-accent hover:opacity-90',
  recording: 'bg-recording-fg text-on-recording hover:opacity-90',
};
const buttonSizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-[13px]',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-6 text-[15px]',
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', loading, icon, className, children, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(buttonBase, buttonVariants[variant], buttonSizes[size], className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

export function ButtonLink({
  href,
  variant = 'secondary',
  size = 'md',
  className,
  children,
  icon,
  ...rest
}: { href: string; variant?: ButtonVariant; size?: ButtonSize; className?: string; children: React.ReactNode; icon?: React.ReactNode } & Omit<
  React.AnchorHTMLAttributes<HTMLAnchorElement>,
  'href'
>) {
  return (
    <Link href={href} className={cn(buttonBase, buttonVariants[variant], buttonSizes[size], className)} {...rest}>
      {icon}
      {children}
    </Link>
  );
}

export const IconButton = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string; size?: 'sm' | 'md'; variant?: 'plain' | 'outline' | 'solid' }
>(function IconButton({ label, size = 'md', variant = 'outline', className, children, ...rest }, ref) {
  return (
    <button
      ref={ref}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex items-center justify-center rounded-full transition-colors duration-200 disabled:opacity-50 shrink-0',
        size === 'md' ? 'size-11' : 'size-9',
        variant === 'outline' && 'border border-divider bg-surface text-fg hover:bg-surface-2',
        variant === 'plain' && 'text-fg-2 hover:bg-surface-2 hover:text-fg',
        variant === 'solid' && 'bg-action text-on-action hover:opacity-90',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
});

// ───────────────────────── Surfaces ─────────────────────────
export function Card({ className, children, as: As = 'div', ...rest }: React.HTMLAttributes<HTMLElement> & { as?: React.ElementType }) {
  return (
    <As className={cn('rounded-[20px] border border-divider bg-surface', className)} {...rest}>
      {children}
    </As>
  );
}

export function CardHeader({ title, subtitle, actions, className }: { title: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-start justify-between gap-3 px-5 pt-5', className)}>
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold text-fg">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[13px] text-fg-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SectionLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('label-caps', className)}>{children}</div>;
}

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode; eyebrow?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="label-caps mb-2">{eyebrow}</div>}
        <h1 className="text-[26px] font-semibold leading-tight tracking-tight text-fg sm:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-sm text-fg-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

// ───────────────────────── Pills, badges, status ─────────────────────────
const toneClasses: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-fg-2',
  info: 'bg-accent-soft text-accent-fg',
  progress: 'bg-accent-soft text-accent-fg',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger-fg',
};

export function Pill({ tone = 'neutral', className, children, icon }: { tone?: Tone; className?: string; children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <span className={cn('inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-[12px] font-medium whitespace-nowrap', toneClasses[tone], className)}>
      {icon}
      {children}
    </span>
  );
}

/** Status badge whose label comes from the State Machine Registry (X-05). */
export function StatusBadge({ machine, state, className }: { machine: MachineName; state: string; className?: string }) {
  const { label, tone } = stateLabel(machine, state);
  return (
    <Pill tone={tone} className={className} icon={tone === 'progress' ? <Loader2 className="size-3 animate-spin" aria-hidden /> : undefined}>
      {label}
    </Pill>
  );
}

export function Chip({ selected, onClick, children, className, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors',
        selected ? 'border-action bg-action text-on-action' : 'border-divider bg-surface text-fg hover:bg-surface-2',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

// ───────────────────────── Forms ─────────────────────────
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...rest }, ref) {
  return (
    <input
      ref={ref}
      className={cn(
        'h-11 w-full rounded-xl border border-divider bg-surface px-3.5 text-[15px] text-fg placeholder:text-fg-3 transition-colors focus:border-accent focus:outline-none disabled:opacity-60',
        className,
      )}
      {...rest}
    />
  );
});

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...rest }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(
        'w-full rounded-xl border border-divider bg-surface px-3.5 py-2.5 text-[15px] text-fg placeholder:text-fg-3 focus:border-accent focus:outline-none',
        className,
      )}
      {...rest}
    />
  );
});

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, children, ...rest }, ref) {
  return (
    <select
      ref={ref}
      className={cn('h-11 w-full rounded-xl border border-divider bg-surface px-3 text-[15px] text-fg focus:border-accent focus:outline-none', className)}
      {...rest}
    >
      {children}
    </select>
  );
});

export function Field({ label, hint, error, children, htmlFor }: { label: React.ReactNode; hint?: React.ReactNode; error?: React.ReactNode; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-[13px] font-medium text-fg">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-[12px] text-fg-2">{hint}</p>}
      {error && (
        <p className="text-[12px] text-danger-fg" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function Switch({ checked, onChange, label, disabled, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean; id?: string }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-200 disabled:opacity-50',
        checked ? 'bg-recording-fg' : 'bg-divider-strong',
      )}
    >
      <span className={cn('inline-block size-5 rounded-full bg-white shadow transition-transform duration-200', checked ? 'translate-x-6' : 'translate-x-1')} />
    </button>
  );
}

// ───────────────────────── Settings-style inset groups ─────────────────────────
export function InsetGroup({ title, footer, children, className }: { title?: React.ReactNode; footer?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('flex flex-col gap-2', className)}>
      {title && <h3 className="label-caps px-1">{title}</h3>}
      <div className="divide-y divide-divider overflow-hidden rounded-[20px] border border-divider bg-surface">{children}</div>
      {footer && <p className="px-1 text-[12px] text-fg-2">{footer}</p>}
    </section>
  );
}

export function InsetRow({ label, description, control, className, htmlFor }: { label: React.ReactNode; description?: React.ReactNode; control?: React.ReactNode; className?: string; htmlFor?: string }) {
  return (
    <div className={cn('flex min-h-14 items-center justify-between gap-4 px-4 py-3', className)}>
      <div className="min-w-0">
        <label htmlFor={htmlFor} className="block text-[14px] font-medium text-fg">
          {label}
        </label>
        {description && <div className="mt-0.5 text-[12.5px] text-fg-2">{description}</div>}
      </div>
      {control && <div className="shrink-0">{control}</div>}
    </div>
  );
}

// ───────────────────────── Tabs ─────────────────────────
export function SegmentedTabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
  ariaLabel,
}: {
  tabs: { value: T; label: React.ReactNode; count?: number }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
  ariaLabel: string;
}) {
  return (
    <div role="tablist" aria-label={ariaLabel} className={cn('flex gap-5 overflow-x-auto border-b border-divider scrollbar-thin', className)}>
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={cn(
            '-mb-px flex h-11 shrink-0 items-center gap-1.5 border-b-2 text-[14px] font-medium transition-colors',
            value === t.value ? 'border-fg text-fg' : 'border-transparent text-fg-2 hover:text-fg',
          )}
        >
          {t.label}
          {t.count !== undefined && <span className="rounded-full bg-surface-2 px-1.5 text-[11px] text-fg-2">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function LinkTabs({ tabs, active, className, ariaLabel }: { tabs: { href: string; label: React.ReactNode; key: string }[]; active: string; className?: string; ariaLabel: string }) {
  return (
    <nav aria-label={ariaLabel} className={cn('flex gap-5 overflow-x-auto border-b border-divider scrollbar-thin', className)}>
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={active === t.key ? 'page' : undefined}
          className={cn(
            '-mb-px flex h-11 shrink-0 items-center border-b-2 text-[14px] font-medium transition-colors',
            active === t.key ? 'border-fg text-fg' : 'border-transparent text-fg-2 hover:text-fg',
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

// ───────────────────────── Feedback ─────────────────────────
export function Banner({ tone = 'info', title, children, action, className }: { tone?: 'info' | 'warning' | 'danger' | 'success'; title?: React.ReactNode; children?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  const Icon = tone === 'warning' ? AlertTriangle : tone === 'danger' ? XCircle : tone === 'success' ? CheckCircle2 : Info;
  const tones = {
    info: 'bg-accent-soft text-fg border-transparent',
    warning: 'bg-warning-soft text-fg border-transparent',
    danger: 'bg-danger-soft text-fg border-transparent',
    success: 'bg-success-soft text-fg border-transparent',
  } as const;
  const iconTone = { info: 'text-accent-fg', warning: 'text-warning', danger: 'text-danger-fg', success: 'text-success' } as const;
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={cn('flex items-start gap-3 rounded-2xl border px-4 py-3', tones[tone], className)}>
      <Icon className={cn('mt-0.5 size-4 shrink-0', iconTone[tone])} aria-hidden />
      <div className="min-w-0 flex-1 text-[13.5px]">
        {title && <div className="font-semibold">{title}</div>}
        {children && <div className={cn(title && 'mt-0.5', 'text-fg-2')}>{children}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function EmptyState({ icon, title, description, action, className }: { icon?: React.ReactNode; title: React.ReactNode; description?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 rounded-[20px] border border-dashed border-divider-strong px-6 py-12 text-center', className)}>
      {icon && <div className="flex size-12 items-center justify-center rounded-full bg-surface-2 text-fg-2">{icon}</div>}
      <div className="text-[15px] font-semibold text-fg">{title}</div>
      {description && <p className="max-w-md text-[13.5px] text-fg-2">{description}</p>}
      {action}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton h-4', className)} aria-hidden />;
}

export function Spinner({ className, label = 'Loading' }: { className?: string; label?: string }) {
  return <Loader2 className={cn('size-5 animate-spin text-fg-2', className)} aria-label={label} role="status" />;
}

/** Honest progress: indeterminate unless a reliable value exists (APP01-F007.2). */
export function Progress({ value, className, label }: { value: number | null | undefined; className?: string; label: string }) {
  const pct = value == null ? null : Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct ?? undefined}
      className={cn('h-1.5 w-full overflow-hidden rounded-full bg-surface-3', className)}
    >
      {pct == null ? <div className="skeleton h-full w-full rounded-full" /> : <div className="h-full rounded-full bg-accent transition-all duration-300" style={{ width: `${pct}%` }} />}
    </div>
  );
}

// ───────────────────────── Dialog (native <dialog>: focus trap + Escape) ─────────────────────────
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const ref = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={cn(
        'm-auto w-[calc(100%-2rem)] rounded-[24px] border border-divider bg-surface p-0 text-fg shadow-[var(--shadow-soft)] backdrop:bg-overlay',
        widths[size],
      )}
      aria-labelledby="dialog-title"
    >
      {open && (
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-start justify-between gap-4 border-b border-divider px-6 py-4">
            <div>
              <h2 id="dialog-title" className="text-[17px] font-semibold">
                {title}
              </h2>
              {description && <p className="mt-1 text-[13.5px] text-fg-2">{description}</p>}
            </div>
            <IconButton label="Close" size="sm" variant="plain" onClick={onClose}>
              <X className="size-4" />
            </IconButton>
          </div>
          <div className="overflow-y-auto px-6 py-5">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-divider px-6 py-4">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}

/** Mandatory confirmation; `requireText` adds a second, typed confirmation for permanent actions. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  tone = 'primary',
  requireText,
  loading,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  confirmLabel?: string;
  tone?: 'primary' | 'danger';
  requireText?: string;
  loading?: boolean;
  children?: React.ReactNode;
}) {
  const [typed, setTyped] = React.useState('');
  // Clear the typed confirmation whenever the dialog closes (state adjusted during render, not in an effect).
  const [wasOpen, setWasOpen] = React.useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open) setTyped('');
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} loading={loading} disabled={!!requireText && typed !== requireText}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
      {requireText && (
        <Field label={<>Type <span className="font-mono">{requireText}</span> to confirm</>} htmlFor="confirm-text">
          <Input id="confirm-text" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
        </Field>
      )}
    </Dialog>
  );
}

// ───────────────────────── Toasts ─────────────────────────
type ToastItem = { id: number; message: React.ReactNode; tone: 'info' | 'success' | 'danger' };
const ToastCtx = React.createContext<(message: React.ReactNode, tone?: ToastItem['tone']) => void>(() => {});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<ToastItem[]>([]);
  const push = React.useCallback((message: React.ReactNode, tone: ToastItem['tone'] = 'info') => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x, { id, message, tone }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 4500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[100] flex flex-col items-center gap-2 px-4 lg:bottom-6">
        {items.map((t) => (
          <div
            key={t.id}
            className={cn(
              'pointer-events-auto max-w-md rounded-full px-4 py-2.5 text-[13.5px] font-medium shadow-[var(--shadow-soft)]',
              t.tone === 'danger' ? 'bg-danger text-white' : 'bg-action text-on-action',
            )}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => React.useContext(ToastCtx);

// ───────────────────────── Menu (simple popover) ─────────────────────────
export function Menu({ trigger, items, align = 'end' }: { trigger: (p: { onClick: () => void; 'aria-expanded': boolean; 'aria-haspopup': 'menu' }) => React.ReactNode; items: ({ label: React.ReactNode; onSelect: () => void; danger?: boolean; icon?: React.ReactNode; disabled?: boolean } | 'separator')[]; align?: 'start' | 'end' }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      {trigger({ onClick: () => setOpen((o) => !o), 'aria-expanded': open, 'aria-haspopup': 'menu' })}
      {open && (
        <div role="menu" className={cn('absolute z-50 mt-2 min-w-52 rounded-2xl border border-divider bg-surface p-1.5 shadow-[var(--shadow-soft)]', align === 'end' ? 'right-0' : 'left-0')}>
          {items.map((it, i) =>
            it === 'separator' ? (
              <div key={i} className="my-1 h-px bg-divider" />
            ) : (
              <button
                key={i}
                role="menuitem"
                disabled={it.disabled}
                onClick={() => {
                  setOpen(false);
                  it.onSelect();
                }}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[14px] hover:bg-surface-2 disabled:opacity-50',
                  it.danger ? 'text-danger-fg' : 'text-fg',
                )}
              >
                {it.icon}
                {it.label}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
}
