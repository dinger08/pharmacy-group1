import clsx from 'clsx';
import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

export function KpiCard({ label, value, icon: I, to, tone = 'blue' }: { label: string; value: string | number; icon: LucideIcon; to?: string; tone?: 'blue' | 'gold' | 'amber' | 'red' }) {
  const body = (
    <>
      <div className={clsx('rounded-xl p-2.5', tone === 'blue' && 'bg-upsa-blue-100 text-upsa-blue-700', tone === 'gold' && 'bg-upsa-gold-100 text-upsa-blue-900', tone === 'amber' && 'bg-amber-50 text-warn-amber', tone === 'red' && 'bg-red-50 text-rx-red')}>
        <I className="h-5 w-5" aria-hidden />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted">{label}</p>
        <p className="text-2xl font-bold tabular-nums text-upsa-blue-900">{value}</p>
      </div>
    </>
  );
  const cls = 'flex items-center gap-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200';
  return to ? <Link to={to} className={clsx(cls, 'hover:ring-upsa-blue-700')}>{body}</Link> : <div className={cls}>{body}</div>;
}
