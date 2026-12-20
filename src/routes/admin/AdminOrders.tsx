import { ShoppingBag } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { OrderStatus } from '../../types';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/ui/Badge';
import { Input, Select } from '../../components/ui/Input';
import { EmptyState, PageHeader, TableWrap, td, th } from '../../components/ui/misc';
import { dayKey, formatDateTime } from '../../lib/dates';
import { formatGHS } from '../../lib/money';
import { STATUS_LABEL } from '../../lib/orderMachine';
import { useAuthStore } from '../../store/authStore';
import { useOrderStore } from '../../store/orderStore';

export default function AdminOrders() {
  const orders = useOrderStore((s) => s.orders);
  const users = useAuthStore((s) => s.users);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const [fulfilment, setFulfilment] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const nameOf = useMemo(() => new Map(users.map((u) => [u.id, u.name])), [users]);
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return orders
      .filter((o) => !status || o.status === status)
      .filter((o) => !fulfilment || o.fulfilment === fulfilment)
      .filter((o) => !from || dayKey(o.createdAt) >= from)
      .filter((o) => !to || dayKey(o.createdAt) <= to)
      .filter((o) => !needle || o.id.toLowerCase().includes(needle) || (nameOf.get(o.userId) ?? '').toLowerCase().includes(needle))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [orders, q, status, fulfilment, from, to, nameOf]);

  return (
    <div>
      <PageHeader title="Orders" subtitle={`${rows.length} of ${orders.length} orders`} />
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Input label="Search" type="search" placeholder="Order ID or customer" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as OrderStatus | '')}>
          <option value="">All statuses</option>
          {(Object.keys(STATUS_LABEL) as OrderStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </Select>
        <Select label="Fulfilment" value={fulfilment} onChange={(e) => setFulfilment(e.target.value)}>
          <option value="">Delivery & pickup</option>
          <option value="delivery">Delivery</option>
          <option value="pickup">Pickup</option>
        </Select>
        <Input label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      {rows.length === 0 ? (
        <EmptyState icon={<ShoppingBag className="h-6 w-6" />} title="No orders match">Try clearing a filter.</EmptyState>
      ) : (
        <TableWrap>
          <table className="w-full min-w-[56rem]">
            <caption className="sr-only">Orders</caption>
            <thead className="bg-upsa-blue-900 text-white">
              <tr>
                <th scope="col" className={th}>Order</th>
                <th scope="col" className={th}>Customer</th>
                <th scope="col" className={th}>Date</th>
                <th scope="col" className={`${th} text-right`}>Items</th>
                <th scope="col" className={`${th} text-right`}>Total</th>
                <th scope="col" className={th}>Fulfilment</th>
                <th scope="col" className={th}>Payment</th>
                <th scope="col" className={th}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((o) => (
                <tr key={o.id} className="hover:bg-upsa-blue-100/40">
                  <td className={td}><Link to={`/admin/orders/${o.id}`} className="font-mono font-semibold text-upsa-blue-700 hover:underline">{o.id}</Link></td>
                  <td className={td}>{nameOf.get(o.userId) ?? 'Unknown'}</td>
                  <td className={`${td} whitespace-nowrap`}>{formatDateTime(o.createdAt)}</td>
                  <td className={`${td} text-right tabular-nums`}>{o.lines.reduce((s, l) => s + l.qty, 0)}</td>
                  <td className={`${td} text-right font-semibold tabular-nums`}>{formatGHS(o.totalPesewas)}</td>
                  <td className={`${td} capitalize`}>{o.fulfilment}</td>
                  <td className={td}><PaymentStatusBadge status={o.payment.status} /></td>
                  <td className={td}><OrderStatusBadge status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
    </div>
  );
}
