import { ChevronRight, Store, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Order } from '../../types';
import { formatDateTime } from '../../lib/dates';
import { formatGHS } from '../../lib/money';
import { OrderStatusBadge } from '../ui/Badge';

export function OrderCard({ order }: { order: Order }) {
  const count = order.lines.reduce((s, l) => s + l.qty, 0);
  return (
    <Link to={`/orders/${order.id}`} className="flex items-center gap-4 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 hover:ring-upsa-blue-700">
      <div className="rounded-xl bg-upsa-blue-100 p-2.5 text-upsa-blue-700">
        {order.fulfilment === 'delivery' ? <Truck className="h-5 w-5" aria-hidden /> : <Store className="h-5 w-5" aria-hidden />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-mono font-semibold">{order.id}</p>
          <OrderStatusBadge status={order.status} />
        </div>
        <p className="mt-0.5 truncate text-sm text-muted">{order.lines.map((l) => l.nameSnapshot).join(', ')}</p>
        <p className="text-xs text-muted">
          {formatDateTime(order.createdAt)} · {count} item{count === 1 ? '' : 's'} · {order.fulfilment === 'delivery' ? 'Delivery' : 'Pickup'}
        </p>
      </div>
      <p className="hidden font-bold tabular-nums text-upsa-blue-900 sm:block">{formatGHS(order.totalPesewas)}</p>
      <ChevronRight className="h-5 w-5 text-muted" aria-hidden />
    </Link>
  );
}
