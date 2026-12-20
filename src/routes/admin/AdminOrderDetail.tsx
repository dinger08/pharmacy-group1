import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { OrderActions } from '../../components/admin/OrderActions';
import { RxImage } from '../../components/admin/RxImage';
import { FulfilmentAndPayment, OrderLines } from '../../components/orders/OrderSummary';
import { OrderStatusTimeline } from '../../components/orders/OrderStatusTimeline';
import { OrderStatusBadge } from '../../components/ui/Badge';
import { ButtonLink } from '../../components/ui/Button';
import { Card, EmptyState } from '../../components/ui/misc';
import { formatDateTime } from '../../lib/dates';
import { useAuthStore } from '../../store/authStore';
import { useOrderStore } from '../../store/orderStore';

export default function AdminOrderDetail() {
  const { id } = useParams();
  const order = useOrderStore((s) => s.orders.find((o) => o.id === id));
  const customer = useAuthStore((s) => s.users.find((u) => u.id === order?.userId));

  if (!order) {
    return <EmptyState title="Order not found" action={<ButtonLink to="/admin/orders">All orders</ButtonLink>}>No order with ID {id}.</EmptyState>;
  }

  return (
    <div className="max-w-6xl">
      <Link to="/admin/orders" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-upsa-blue-700 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden /> All orders
      </Link>
      <div className="mb-6">
        <h1 className="flex flex-wrap items-center gap-3 text-2xl font-semibold text-upsa-blue-900">
          <span className="font-mono">{order.id}</span> <OrderStatusBadge status={order.status} />
        </h1>
        <p className="mt-1 text-sm text-muted">
          {customer?.name} · {customer?.email} · {customer?.phone} · placed {formatDateTime(order.createdAt)}
        </p>
      </div>

      <Card as="section" className="mb-6 p-4">
        <h2 className="mb-3 font-semibold text-upsa-blue-900">Actions</h2>
        <OrderActions order={order} />
        {order.rejectionReason && order.status === 'REJECTED' && <p className="mt-3 text-sm text-rx-red">Rejected: {order.rejectionReason}</p>}
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <h2 className="border-b border-slate-200 px-4 py-3 text-lg text-upsa-blue-900">Items</h2>
            <OrderLines order={order} highlightRx />
          </Card>
          <FulfilmentAndPayment order={order} />
          {order.pickupCode && <p className="text-sm text-muted">Pickup code is shown to the customer only. Ask for it at the counter.</p>}
          {order.prescription && (
            <Card className="p-4">
              <h2 className="mb-3 text-lg text-upsa-blue-900">Prescription</h2>
              <div className="max-w-md"><RxImage rx={order.prescription} /></div>
              <p className="mt-2 text-sm text-muted">
                {order.prescription.doctorName && <>Doctor: {order.prescription.doctorName} · </>}
                {order.prescription.notes && <>Notes: {order.prescription.notes} · </>}
                Uploaded {formatDateTime(order.prescription.uploadedAt)}
              </p>
            </Card>
          )}
        </div>
        <Card as="section" className="h-fit p-5">
          <h2 className="mb-4 text-lg text-upsa-blue-900">History</h2>
          <OrderStatusTimeline order={order} />
        </Card>
      </div>
    </div>
  );
}
