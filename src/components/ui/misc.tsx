import clsx from 'clsx';
import { Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';

export function Spinner({ className, label = 'Loading' }: { className?: string; label?: string }) {
  return (
    <span role="status" className="inline-flex items-center">
      <Loader2 className={clsx('h-5 w-5 animate-spin text-upsa-blue-700', className)} aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      {icon && <div className="mb-3 rounded-full bg-upsa-blue-100 p-3 text-upsa-blue-700">{icon}</div>}
      <h3 className="text-lg font-semibold text-upsa-blue-900">{title}</h3>
      {children && <div className="mt-1 max-w-md text-sm text-muted">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Card({ className, children, as: As = 'div' }: { className?: string; children: ReactNode; as?: 'div' | 'section' | 'article' | 'li' }) {
  return <As className={clsx('rounded-xl bg-white shadow-sm ring-1 ring-slate-200', className)}>{children}</As>;
}

export function PageHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold text-upsa-blue-900 sm:text-3xl">{title}</h1>
        <div className="mt-2 h-1 w-14 rounded bg-upsa-gold-500" aria-hidden />
        {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Scrollable table wrapper so tables stay tables on small screens. */
export function TableWrap({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx('overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200', className)}>{children}</div>;
}

export const th = 'px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide';
export const td = 'px-3 py-2.5 align-top text-sm';

export function InfoBox({ tone = 'blue', children, icon, className }: { tone?: 'blue' | 'red' | 'gold' | 'green'; children: ReactNode; icon?: ReactNode; className?: string }) {
  const tones = {
    blue: 'bg-upsa-blue-100 text-upsa-blue-900 border-upsa-blue-700',
    red: 'bg-red-50 text-red-900 border-rx-red',
    gold: 'bg-upsa-gold-100 text-upsa-blue-900 border-upsa-gold-500',
    green: 'bg-green-50 text-green-900 border-otc-green',
  };
  return (
    <div className={clsx('flex gap-3 rounded-xl border-l-4 p-4 text-sm', tones[tone], className)}>
      {icon && <div className="shrink-0">{icon}</div>}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function QtyStepper({ value, min = 1, max, onChange, label }: { value: number; min?: number; max: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white" role="group" aria-label={label}>
      <button type="button" className="h-10 w-10 rounded-l-lg text-lg font-semibold text-upsa-blue-700 hover:bg-upsa-blue-100 disabled:opacity-40" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Decrease ${label}`}>
        −
      </button>
      <span className="w-10 text-center font-semibold tabular-nums" aria-live="polite">{value}</span>
      <button type="button" className="h-10 w-10 rounded-r-lg text-lg font-semibold text-upsa-blue-700 hover:bg-upsa-blue-100 disabled:opacity-40" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`Increase ${label}`}>
        +
      </button>
    </div>
  );
}
