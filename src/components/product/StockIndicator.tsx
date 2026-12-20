import clsx from 'clsx';
import type { Medicine } from '../../types';
import { isExpired } from '../../lib/stock';

export function stockText(med: Medicine, now = new Date()): { text: string; tone: 'green' | 'amber' | 'red' } {
  if (isExpired(med, now) || !med.active) return { text: 'Unavailable', tone: 'red' };
  if (med.stock <= 0) return { text: 'Out of stock', tone: 'red' };
  if (med.stock <= med.lowStockThreshold) return { text: `Only ${med.stock} left`, tone: 'amber' };
  return { text: 'In stock', tone: 'green' };
}

export function StockIndicator({ med, className }: { med: Medicine; className?: string }) {
  const { text, tone } = stockText(med);
  return (
    <span className={clsx('inline-flex items-center gap-1.5 text-xs font-semibold', tone === 'green' && 'text-otc-green', tone === 'amber' && 'text-warn-amber', tone === 'red' && 'text-rx-red', className)}>
      <span className={clsx('h-2 w-2 rounded-full', tone === 'green' && 'bg-otc-green', tone === 'amber' && 'bg-warn-amber', tone === 'red' && 'bg-rx-red')} aria-hidden />
      {text}
    </span>
  );
}
