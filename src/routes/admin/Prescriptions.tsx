import clsx from 'clsx';
import { ClipboardCheck } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { OrderActions } from '../../components/admin/OrderActions';
import { RxImage } from '../../components/admin/RxImage';
import { OrderLines } from '../../components/orders/OrderSummary';
import { Card, EmptyState, PageHeader } from '../../components/ui/misc';
import { formatDateTime, waitingLabel } from '../../lib/dates';
import { formatGHS } from '../../lib/money';
import { useAuthStore } from '../../store/authStore';
import { useOrderStore } from '../../store/orderStore';

export default function Prescriptions() {
  const orders = useOrderStore((s) => s.orders);
  const users = useAuthStore((s) => s.users);
  const queue = orders.filter((o) => o.status === 'PENDING_REVIEW').sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const selected = queue.find((o) => o.id === selectedId) ?? queue[0];
  const customer = users.find((u) => u.id === selected?.userId);

  return (
    <div>
      <PageHeader title="Prescription review" subtitle={`${queue.length} waiting, oldest first.`} />
      {queue.length === 0 ? (
        <EmptyState icon={<ClipboardCheck className="h-6 w-6" />} title="All caught up">No prescriptions are waiting for review.</EmptyState>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
          <ul className="space-y-2" aria-label="Review queue">
            {queue.map((o) => {
              const u = users.find((x) => x.id === o.userId);
              const active = o.id === selected?.id;
              return (
                <li key={o.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(o.id)}
                    aria-current={active ? 'true' : undefined}
                    className={clsx('w-full rounded-xl p-3 text-left ring-1', active ? 'bg-upsa-blue-900 text-white ring-upsa-blue-900' : 'bg-white ring-slate-200 hover:ring-upsa-blue-700')}
                  >
                    <p className="font-mono text-sm font-semibold">{o.id}</p>
                    <p className={clsx('text-sm', active ? 'text-blue-100' : 'text-muted')}>{u?.name ?? 'Unknown customer'}</p>
                    <p className={clsx('mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold', active ? 'bg-upsa-gold-500 text-upsa-blue-900' : 'bg-upsa-gold-100 text-upsa-blue-900')}>
                      {waitingLabel(o.history.at(-1)?.at ?? o.createdAt)}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>

          {selected && (
            <Card as="section" className="space-y-5 p-5" aria-label={`Review ${selected.id}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl text-upsa-blue-900">
                    <Link to={`/admin/orders/${selected.id}`} className="font-mono hover:underline">{selected.id}</Link>
                  </h2>
                  <p className="text-sm text-muted">Placed {formatDateTime(selected.createdAt)} · {formatGHS(selected.totalPesewas)} · {selected.fulfilment}</p>
                </div>
              </div>
              <div className="grid gap-5 xl:grid-cols-2">
                <div className="space-y-3">
                  {selected.prescription ? <RxImage rx={selected.prescription} /> : <p className="text-sm text-rx-red">No prescription image attached.</p>}
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div><dt className="text-muted">Doctor</dt><dd className="font-medium">{selected.prescription?.doctorName ?? 'Not given'}</dd></div>
                    <div><dt className="text-muted">Uploaded</dt><dd className="font-medium">{selected.prescription && formatDateTime(selected.prescription.uploadedAt)}</dd></div>
                    <div className="col-span-2"><dt className="text-muted">Customer notes</dt><dd className="font-medium">{selected.prescription?.notes ?? 'None'}</dd></div>
                  </dl>
                </div>
                <div className="space-y-4">
                  <div className="rounded-xl bg-bg p-3 text-sm">
                    <p className="font-semibold">{customer?.name}</p>
                    <p className="text-muted">{customer?.email} · {customer?.phone}</p>
                  </div>
                  <div className="overflow-hidden rounded-xl ring-1 ring-slate-200">
                    <OrderLines order={selected} highlightRx />
                  </div>
                  <p className="text-xs text-muted">Rx lines are highlighted.</p>
                  <OrderActions order={selected} />
                </div>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
