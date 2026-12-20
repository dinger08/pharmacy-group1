import { ArrowLeft, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { Prescription } from '../types';
import { RxUploadStep } from '../components/checkout/RxUploadStep';
import { FulfilmentAndPayment, OrderLines } from '../components/orders/OrderSummary';
import { OrderStatusTimeline } from '../components/orders/OrderStatusTimeline';
import { OrderStatusBadge } from '../components/ui/Badge';
import { Button, ButtonLink } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Card, EmptyState, InfoBox } from '../components/ui/misc';
import { formatDateTime } from '../lib/dates';
import { canTransition } from '../lib/orderMachine';
import { isSellable } from '../lib/stock';
import { useCurrentUser } from '../store/authStore';
import { useCartStore } from '../store/cartStore';
import { useCatalogueStore } from '../store/catalogueStore';
import { useOrderStore } from '../store/orderStore';
import { toast } from '../store/uiStore';

export default function OrderDetail() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const user = useCurrentUser()!;
  const order = useOrderStore((s) => s.orders.find((o) => o.id === id));
  const transition = useOrderStore((s) => s.transition);
  const medicines = useCatalogueStore((s) => s.medicines);
  const addToCart = useCartStore((s) => s.add);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [reupload, setReupload] = useState(false);
  const [newRx, setNewRx] = useState<Prescription | undefined>();

  if (!order || order.userId !== user.id) {
    return (
      <EmptyState title="Order not found" action={<ButtonLink to="/orders">My orders</ButtonLink>}>
        We couldn't find that order in your account.
      </EmptyState>
    );
  }
  const o = order;
  const placed = params.get('placed') === '1';
  const canCancel = canTransition(o, 'CANCELLED', 'customer');

  function cancel() {
    try {
      const r = transition(o.id, 'CANCELLED', { actor: 'customer', note: 'Cancelled by customer' });
      setConfirmCancel(false);
      toast(r.payment.status === 'refunded' ? 'Order cancelled. Refund issued (demo).' : 'Order cancelled.', 'success');
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  }

  function resubmit() {
    if (!newRx) return;
    try {
      transition(o.id, 'PENDING_REVIEW', { actor: 'customer', prescription: newRx });
      setReupload(false);
      setNewRx(undefined);
      toast('New prescription sent for review.', 'success');
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  }

  function reorder() {
    let added = 0;
    const skipped: string[] = [];
    for (const l of o.lines) {
      const m = medicines.find((x) => x.id === l.medicineId);
      if (m && isSellable(m)) {
        addToCart(m, l.qty);
        added++;
      } else skipped.push(l.nameSnapshot);
    }
    if (added) toast(`${added} item${added === 1 ? '' : 's'} added to your cart.`, 'success');
    if (skipped.length) toast(`Not available right now: ${skipped.join(', ')}`, 'warning', 8000);
    if (added) navigate('/cart');
  }

  return (
    <div className="max-w-5xl">
      <Link to="/orders" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-upsa-blue-700 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden /> My orders
      </Link>

      {placed && (
        <InfoBox tone="green" icon={<CheckCircle2 className="h-5 w-5 text-otc-green" />} className="mb-5">
          <div className="flex items-start justify-between gap-3">
            <p>
              <strong>Order placed!</strong>{' '}
              {o.status === 'PENDING_REVIEW' ? "A pharmacist will review your prescription shortly. We'll update the status here." : 'Your order is confirmed.'}
            </p>
            <button type="button" className="text-sm underline" onClick={() => setParams({}, { replace: true })}>Dismiss</button>
          </div>
        </InfoBox>
      )}

      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex flex-wrap items-center gap-3 text-2xl font-semibold text-upsa-blue-900">
            Order <span className="font-mono">{o.id}</span>
            <OrderStatusBadge status={o.status} />
          </h1>
          <p className="mt-1 text-sm text-muted">Placed {formatDateTime(o.createdAt)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {o.status === 'COMPLETED' && (
            <Button variant="accent" onClick={reorder}>
              <RotateCcw className="h-4 w-4" aria-hidden /> Reorder
            </Button>
          )}
          {canCancel && o.status !== 'REJECTED' && (
            <Button variant="secondary" onClick={() => setConfirmCancel(true)}>
              <XCircle className="h-4 w-4" aria-hidden /> Cancel order
            </Button>
          )}
        </div>
      </div>

      {o.status === 'REJECTED' && (
        <div className="mb-6 rounded-xl border-l-4 border-rx-red bg-red-50 p-4">
          <p className="font-semibold text-rx-red">Your prescription was not accepted</p>
          <p className="mt-1 text-sm text-red-900">
            Reason: <strong>{o.rejectionReason}</strong>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={() => setReupload(true)}>Upload new prescription</Button>
            <Button variant="secondary" onClick={() => setConfirmCancel(true)}>Cancel order</Button>
          </div>
        </div>
      )}

      {o.fulfilment === 'pickup' && o.pickupCode && o.status !== 'CANCELLED' && o.status !== 'COMPLETED' && (
        <div className="mb-6 rounded-xl bg-upsa-blue-900 p-5 text-center text-white">
          <p className="text-sm uppercase tracking-widest text-upsa-gold-500">Pickup code</p>
          <p className="mt-1 font-mono text-4xl font-bold tracking-[0.3em] sm:text-5xl" aria-label={`Pickup code ${o.pickupCode.split('').join(' ')}`}>
            {o.pickupCode}
          </p>
          <p className="mt-2 text-sm text-blue-100">
            {o.status === 'READY_FOR_PICKUP' ? 'Your order is ready. Show this code at the counter.' : "Show this code at the counter when we tell you it's ready."}
          </p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <h2 className="border-b border-slate-200 px-4 py-3 text-lg text-upsa-blue-900">Items</h2>
            <OrderLines order={o} />
          </Card>
          <FulfilmentAndPayment order={o} />
          {o.prescription && (
            <Card className="flex items-center gap-4 p-4">
              <img src={o.prescription.imageDataUrl} alt="Your uploaded prescription" className="h-24 w-20 rounded-lg object-cover ring-1 ring-slate-200" />
              <div className="text-sm">
                <p className="font-semibold text-upsa-blue-900">Prescription</p>
                <p className="text-muted">{o.prescription.fileName} · uploaded {formatDateTime(o.prescription.uploadedAt)}</p>
                {o.prescription.doctorName && <p className="text-muted">Doctor: {o.prescription.doctorName}</p>}
              </div>
            </Card>
          )}
        </div>
        <Card as="section" className="h-fit p-5">
          <h2 className="mb-4 text-lg text-upsa-blue-900">Status</h2>
          <OrderStatusTimeline order={o} />
        </Card>
      </div>

      <Modal
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title="Cancel this order?"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmCancel(false)}>Keep order</Button>
            <Button variant="danger" onClick={cancel}>Yes, cancel</Button>
          </>
        }
      >
        <p className="text-sm">
          The items go back into stock.
          {o.payment.status === 'paid' && o.payment.method !== 'cash' && ' Your payment will be refunded (demo).'}
        </p>
      </Modal>

      <Modal
        open={reupload}
        onClose={() => setReupload(false)}
        title="Upload a new prescription"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReupload(false)}>Cancel</Button>
            <Button onClick={resubmit} disabled={!newRx}>Send for review</Button>
          </>
        }
      >
        <RxUploadStep value={newRx} onChange={setNewRx} />
      </Modal>
    </div>
  );
}
