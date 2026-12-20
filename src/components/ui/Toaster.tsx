import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import clsx from 'clsx';
import { useUiStore, type ToastKind } from '../../store/uiStore';

const icon: Record<ToastKind, typeof Info> = { success: CheckCircle2, error: XCircle, info: Info, warning: AlertTriangle };
const tone: Record<ToastKind, string> = {
  success: 'border-otc-green',
  error: 'border-rx-red',
  info: 'border-upsa-blue-700',
  warning: 'border-warn-amber',
};
const iconTone: Record<ToastKind, string> = { success: 'text-otc-green', error: 'text-rx-red', info: 'text-upsa-blue-700', warning: 'text-warn-amber' };

export function Toaster() {
  const toasts = useUiStore((s) => s.toasts);
  const dismiss = useUiStore((s) => s.dismiss);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-4 sm:items-end" aria-live="polite" aria-atomic="false" role="status">
      {toasts.map((t) => {
        const Icon = icon[t.kind];
        return (
          <div key={t.id} className={clsx('pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border-l-4 bg-white p-3 shadow-lg ring-1 ring-slate-200', tone[t.kind])}>
            <Icon className={clsx('mt-0.5 h-5 w-5 shrink-0', iconTone[t.kind])} aria-hidden />
            <p className="flex-1 text-sm text-ink">{t.message}</p>
            <button type="button" className="rounded p-0.5 text-muted hover:bg-slate-100" onClick={() => dismiss(t.id)} aria-label="Dismiss notification">
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
