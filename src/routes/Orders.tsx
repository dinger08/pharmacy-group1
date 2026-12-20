import clsx from 'clsx';
import { Package } from 'lucide-react';
import { useState } from 'react';
import { OrderCard } from '../components/orders/OrderCard';
import { ButtonLink } from '../components/ui/Button';
import { EmptyState, PageHeader } from '../components/ui/misc';
import { isActive } from '../lib/orderMachine';
import { useCurrentUser } from '../store/authStore';
import { useOrderStore } from '../store/orderStore';
import type { Order } from '../types';

type Tab = 'active' | 'completed' | 'cancelled';
const FILTERS: Record<Tab, (o: Order) => boolean> = {
  active: (o) => isActive(o.status),
  completed: (o) => o.status === 'COMPLETED',
  cancelled: (o) => o.status === 'CANCELLED',
};

export default function Orders() {
  const user = useCurrentUser()!;
  const all = useOrderStore((s) => s.orders);
  const mine = all.filter((o) => o.userId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const [tab, setTab] = useState<Tab>('active');
  const shown = mine.filter(FILTERS[tab]);

  return (
    <div className="max-w-4xl">
      <PageHeader title="My orders" />
      <div className="mb-4 flex gap-2" role="group" aria-label="Filter orders">
        {(Object.keys(FILTERS) as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tab === t}
            onClick={() => setTab(t)}
            className={clsx('rounded-full px-4 py-1.5 text-sm font-semibold capitalize', tab === t ? 'bg-upsa-blue-900 text-white' : 'bg-white text-ink ring-1 ring-slate-200 hover:bg-upsa-blue-100')}
          >
            {t} <span className="opacity-70">({mine.filter(FILTERS[t]).length})</span>
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <EmptyState icon={<Package className="h-6 w-6" />} title={`No ${tab} orders`} action={mine.length === 0 && <ButtonLink to="/shop">Start shopping</ButtonLink>}>
          {mine.length === 0 ? "You haven't placed any orders yet." : 'Try another filter.'}
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {shown.map((o) => (
            <li key={o.id}>
              <OrderCard order={o} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
