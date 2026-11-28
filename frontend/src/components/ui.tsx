import clsx from 'clsx';
import { ChevronLeft, ChevronRight, Loader2, X, type LucideIcon } from 'lucide-react';
import {
  forwardRef,
  useEffect,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import type { Tone } from '@/lib/constants';
import { initials } from '@/lib/format';
import { mediaUrl } from '@/lib/api';

/* ───────────── Button ───────────── */
type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'navy';
type Size = 'sm' | 'md' | 'lg';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand-500 text-white hover:bg-brand-600 shadow-sm shadow-brand-500/30',
  navy: 'bg-navy-800 text-white hover:bg-navy-700 shadow-sm',
  secondary: 'bg-cyan-50 text-cyan-700 hover:bg-cyan-100',
  outline: 'border border-slate-200 bg-white text-navy-800 hover:border-navy-300 hover:bg-slate-50',
  ghost: 'text-navy-700 hover:bg-slate-100',
  danger: 'bg-red-600 text-white hover:bg-red-700',
};
const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-sm gap-1.5',
  md: 'h-11 px-5 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: LucideIcon;
  block?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading, icon: Icon, block, className, children, disabled, ...rest }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={clsx(
        'inline-flex select-none items-center justify-center rounded-xl font-semibold transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-60',
        VARIANTS[variant],
        SIZES[size],
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : Icon ? <Icon className="h-4 w-4" /> : null}
      {children}
    </button>
  ),
);
Button.displayName = 'Button';

/* ───────────── Form fields ───────────── */
interface FieldProps {
  label?: string;
  error?: string;
  hint?: string;
}

export function Field({ label, error, hint, children }: FieldProps & { children: ReactNode }) {
  return (
    <div>
      {label && <label className="label">{label}</label>}
      {children}
      {error ? (
        <p className="mt-1 text-xs font-medium text-red-600">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & FieldProps & { icon?: LucideIcon }>(
  ({ label, error, hint, icon: Icon, className, ...rest }, ref) => (
    <Field label={label} error={error} hint={hint}>
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />}
        <input ref={ref} className={clsx('input', Icon && 'pl-10', error && 'border-red-300', className)} {...rest} />
      </div>
    </Field>
  ),
);
Input.displayName = 'Input';

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & FieldProps>(
  ({ label, error, hint, className, children, ...rest }, ref) => (
    <Field label={label} error={error} hint={hint}>
      <select ref={ref} className={clsx('input appearance-none bg-[length:16px] pr-9', className)} {...rest}>
        {children}
      </select>
    </Field>
  ),
);
Select.displayName = 'Select';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps>(
  ({ label, error, hint, className, ...rest }, ref) => (
    <Field label={label} error={error} hint={hint}>
      <textarea ref={ref} className={clsx('input min-h-[110px] resize-y', className)} {...rest} />
    </Field>
  ),
);
Textarea.displayName = 'Textarea';

export function Toggle({
  checked,
  onChange,
  label,
  description,
  icon: Icon,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
  icon?: LucideIcon;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={clsx(
        'flex w-full items-center gap-3 rounded-xl border p-3 text-left transition',
        checked ? 'border-cyan-500 bg-cyan-50/60' : 'border-slate-200 bg-white hover:border-slate-300',
      )}
    >
      {Icon && (
        <span className={clsx('grid h-9 w-9 place-items-center rounded-lg', checked ? 'bg-cyan-500 text-white' : 'bg-slate-100 text-slate-500')}>
          <Icon className="h-4 w-4" />
        </span>
      )}
      <span className="flex-1">
        <span className="block text-sm font-semibold">{label}</span>
        {description && <span className="block text-xs text-slate-500">{description}</span>}
      </span>
      <span className={clsx('relative h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-cyan-500' : 'bg-slate-300')}>
        <span className={clsx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition', checked ? 'left-[22px]' : 'left-0.5')} />
      </span>
    </button>
  );
}

/* ───────────── Display ───────────── */
const TONES: Record<Tone, string> = {
  slate: 'bg-slate-100 text-slate-700',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  amber: 'bg-amber-50 text-amber-700 ring-amber-600/15',
  red: 'bg-red-50 text-red-700 ring-red-600/15',
  blue: 'bg-sky-50 text-sky-700 ring-sky-600/15',
  navy: 'bg-navy-50 text-navy-700 ring-navy-600/15',
  orange: 'bg-brand-50 text-brand-700 ring-brand-600/15',
  cyan: 'bg-cyan-50 text-cyan-700 ring-cyan-600/15',
};

export function Badge({ tone = 'slate', children, icon: Icon, className }: { tone?: Tone; children: ReactNode; icon?: LucideIcon; className?: string }) {
  return (
    <span className={clsx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ring-transparent', TONES[tone], className)}>
      {Icon && <Icon className="h-3.5 w-3.5" />}
      {children}
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={clsx('h-6 w-6 animate-spin text-cyan-500', className)} />;
}

export function PageLoader() {
  return (
    <div className="grid min-h-[50vh] place-items-center" role="status" aria-label="Cargando">
      <div className="relative grid h-20 w-20 place-items-center">
        <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-cyan-500/15 border-r-cyan-500 border-t-brand-500" />
        <img src="/logo-mark.png" alt="" className="h-14 w-14 animate-pulse rounded-2xl" />
      </div>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('animate-pulse rounded-xl bg-slate-200/70', className)} />;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-navy-50 text-navy-600">
        <Icon className="h-7 w-7" />
      </span>
      <h3 className="text-lg font-bold">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'navy',
  hint,
}: {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  tone?: 'navy' | 'orange' | 'cyan' | 'green';
  hint?: string;
}) {
  const colors = {
    navy: 'bg-navy-800 text-white',
    orange: 'bg-brand-500 text-white',
    cyan: 'bg-cyan-500 text-white',
    green: 'bg-emerald-500 text-white',
  };
  return (
    <div className="card flex items-center gap-4 p-5">
      <span className={clsx('grid h-12 w-12 shrink-0 place-items-center rounded-2xl', colors[tone])}>
        <Icon className="h-6 w-6" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        <p className="text-2xl font-extrabold text-navy-900">{value}</p>
        {hint && <p className="truncate text-xs text-slate-500">{hint}</p>}
      </div>
    </div>
  );
}

export function Avatar({ name, url, size = 40 }: { name?: string; url?: string; size?: number }) {
  return url ? (
    <img src={mediaUrl(url)} alt={name} style={{ width: size, height: size }} className="rounded-full object-cover" />
  ) : (
    <span
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      className="grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-navy-700 to-cyan-600 font-bold text-white"
    >
      {initials(name)}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);
  if (!open) return null;
  const widths = { sm: 'sm:max-w-md', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl', xl: 'sm:max-w-4xl' };
  return createPortal(
    <div className="fixed inset-0 z-[2000] flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm" onClick={onClose} />
      <div className={clsx('relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-lift animate-fade-in sm:rounded-3xl', widths[size])}>
        {title !== undefined && (
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h3 className="text-lg font-bold">{title}</h3>
            <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Cerrar">
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <div className="mt-6 flex items-center justify-center gap-2">
      <Button variant="outline" size="sm" icon={ChevronLeft} disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Anterior
      </Button>
      <span className="px-3 text-sm font-semibold text-slate-600">
        {page} / {pages}
      </span>
      <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Siguiente <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}

export function Tabs<T extends string>({
  value,
  onChange,
  items,
}: {
  value: T;
  onChange: (v: T) => void;
  items: { value: T; label: string; count?: number }[];
}) {
  return (
    <div className="scrollbar-none -mx-1 flex gap-1 overflow-x-auto px-1">
      {items.map((it) => (
        <button
          key={it.value}
          onClick={() => onChange(it.value)}
          className={clsx('chip shrink-0', value === it.value && 'chip-active')}
        >
          {it.label}
          {it.count !== undefined && (
            <span className={clsx('rounded-full px-1.5 text-[10px]', value === it.value ? 'bg-white/20' : 'bg-slate-100')}>{it.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

export function Img({ src, alt, className }: { src?: string; alt?: string; className?: string }) {
  return (
    <img
      src={mediaUrl(src)}
      alt={alt ?? ''}
      loading="lazy"
      className={className}
      onError={(e) => {
        const el = e.currentTarget;
        if (!el.dataset.fallback) {
          el.dataset.fallback = '1';
          el.src = '/placeholder-property.svg';
        }
      }}
    />
  );
}
