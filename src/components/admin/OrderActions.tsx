import { useState } from 'react';
import type { Order, OrderStatus } from '../../types';
import { nextStatuses, REJECTION_REASONS, STATUS_LABEL } from '../../lib/orderMachine';
import { useOrderStore } from '../../store/orderStore';
import { toast } from '../../store/uiStore';
import { Button, type ButtonVariant } from '../ui/Button';
import { Input, Select } from '../ui/Input';
import { Modal } from '../ui/Modal';

const ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  CONFIRMED: 'Approve prescription',
  REJECTED: 'Reject prescription',
  PACKED: 'Mark packed',
  OUT_FOR_DELIVERY: 'Send out for delivery',
  READY_FOR_PICKUP: 'Mark ready for pickup',
  COMPLETED: 'Mark completed',
  CANCELLED: 'Cancel order',
};
const ACTION_VARIANT: Partial<Record<OrderStatus, ButtonVariant>> = { CONFIRMED: 'success', REJECTED: 'danger', CANCELLED: 'secondary' };

/** Buttons for exactly the valid next transitions (driven by lib/orderMachine). */
export function OrderActions({ order, onDone }: { order: Order; onDone?: (o: Order) => void }) {
  const transition = useOrderStore((s) => s.transition);
  const [dialog, setDialog] = useState<'reject' | 'pickup' | 'cancel' | null>(null);
  const [reason, setReason] = useState<string>('');
  const [other, setOther] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const actions = nextStatuses(order, 'pharmacist');

  function run(to: OrderStatus, extra: { rejectionReason?: string; pickupCode?: string } = {}) {
    try {
      const o = transition(order.id, to, { actor: 'pharmacist', ...extra });
      toast(`${order.id}: ${STATUS_LABEL[to]}`, 'success', 3000);
      setDialog(null);
      setError(null);
      setReason('');
      setOther('');
      setCode('');
      onDone?.(o);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function click(to: OrderStatus) {
    setError(null);
    if (to === 'REJECTED') setDialog('reject');
    else if (to === 'CANCELLED') setDialog('cancel');
    else if (to === 'COMPLETED' && order.status === 'READY_FOR_PICKUP') setDialog('pickup');
    else run(to);
  }

  if (actions.length === 0) return <p className="text-sm text-muted">No further actions: this order is {STATUS_LABEL[order.status].toLowerCase()}.</p>;

  const finalReason = reason === 'Other' ? other.trim() && `Other: ${other.trim()}` : reason;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {actions.map((to) => (
          <Button key={to} variant={ACTION_VARIANT[to] ?? 'primary'} onClick={() => click(to)}>
            {ACTION_LABEL[to] ?? STATUS_LABEL[to]}
          </Button>
        ))}
      </div>
      {error && !dialog && <p className="mt-2 text-sm text-rx-red" role="alert">{error}</p>}

      <Modal
        open={dialog === 'reject'}
        onClose={() => setDialog(null)}
        title="Reject prescription"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>Back</Button>
            <Button variant="danger" disabled={!finalReason} onClick={() => run('REJECTED', { rejectionReason: finalReason || undefined })}>Reject</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select label="Reason" required value={reason} onChange={(e) => setReason(e.target.value)} data-autofocus>
            <option value="">Choose a reason…</option>
            {REJECTION_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </Select>
          {reason === 'Other' && <Input label="Describe the problem" required value={other} onChange={(e) => setOther(e.target.value)} />}
          <p className="text-xs text-muted">The customer sees this reason and can upload a new prescription or cancel.</p>
          {error && <p className="text-sm text-rx-red" role="alert">{error}</p>}
        </div>
      </Modal>

      <Modal
        open={dialog === 'pickup'}
        onClose={() => setDialog(null)}
        title="Confirm pickup"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>Back</Button>
            <Button onClick={() => run('COMPLETED', { pickupCode: code })} disabled={code.trim().length !== 6}>Complete</Button>
          </>
        }
      >
        <form onSubmit={(e) => { e.preventDefault(); run('COMPLETED', { pickupCode: code }); }}>
          <Input label="Customer's pickup code" required maxLength={6} autoComplete="off" className="font-mono uppercase tracking-widest" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} hint="Ask the customer to show their 6-character code." error={error ?? undefined} />
        </form>
      </Modal>

      <Modal
        open={dialog === 'cancel'}
        onClose={() => setDialog(null)}
        title="Cancel order?"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>Keep order</Button>
            <Button variant="danger" onClick={() => run('CANCELLED')}>Cancel order</Button>
          </>
        }
      >
        <p className="text-sm">Stock is restored.{order.payment.status === 'paid' && order.payment.method !== 'cash' && ' The payment is marked refunded (demo).'}</p>
        {error && <p className="mt-2 text-sm text-rx-red" role="alert">{error}</p>}
      </Modal>
    </>
  );
}
