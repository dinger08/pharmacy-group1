import type { Order } from '../../types';
import { deliveryZones } from '../../data/seed';
import { formatGHS } from '../../lib/money';
import { STORE_ADDRESS } from '../../lib/delivery';
import { PaymentStatusBadge, RxBadge } from '../ui/Badge';
import { Card, td, th } from '../ui/misc';

const PAY_LABEL = { momo: 'Mobile Money', card: 'Card (demo)', cash: 'Cash' } as const;

export function OrderLines({ order, highlightRx = false }: { order: Order; highlightRx?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[28rem]">
        <caption className="sr-only">Items in order {order.id}</caption>
        <thead className="bg-bg text-muted">
          <tr>
            <th scope="col" className={th}>Item</th>
            <th scope="col" className={`${th} text-right`}>Price</th>
            <th scope="col" className={`${th} text-right`}>Qty</th>
            <th scope="col" className={`${th} text-right`}>Total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {order.lines.map((l) => (
            <tr key={l.medicineId} className={highlightRx && l.requiresPrescription ? 'bg-red-50/70' : undefined}>
              <td className={td}>
                <span className="mr-2 font-medium">{l.nameSnapshot}</span>
                <RxBadge rx={l.requiresPrescription} />
              </td>
              <td className={`${td} text-right tabular-nums`}>{formatGHS(l.unitPricePesewas)}</td>
              <td className={`${td} text-right tabular-nums`}>{l.qty}</td>
              <td className={`${td} text-right font-semibold tabular-nums`}>{formatGHS(l.unitPricePesewas * l.qty)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t border-slate-200 text-sm">
          <tr>
            <th scope="row" colSpan={3} className="px-3 pt-3 text-right font-normal text-muted">Subtotal</th>
            <td className="px-3 pt-3 text-right tabular-nums">{formatGHS(order.subtotalPesewas)}</td>
          </tr>
          <tr>
            <th scope="row" colSpan={3} className="px-3 py-1 text-right font-normal text-muted">{order.fulfilment === 'pickup' ? 'Pickup' : 'Delivery'}</th>
            <td className="px-3 py-1 text-right tabular-nums">{order.deliveryFeePesewas === 0 ? 'Free' : formatGHS(order.deliveryFeePesewas)}</td>
          </tr>
          <tr>
            <th scope="row" colSpan={3} className="px-3 pb-3 text-right text-base font-semibold">Total</th>
            <td className="px-3 pb-3 text-right text-base font-bold tabular-nums text-upsa-blue-900">{formatGHS(order.totalPesewas)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export function FulfilmentAndPayment({ order }: { order: Order }) {
  const zone = deliveryZones.find((z) => z.id === order.deliveryZoneId);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Card className="p-4">
        <h3 className="mb-1 font-semibold text-upsa-blue-900">{order.fulfilment === 'delivery' ? 'Delivery' : 'Pickup'}</h3>
        <p className="text-sm text-muted">
          {order.fulfilment === 'delivery' ? (
            <>
              {zone?.name} · {zone?.etaText}
              <br />
              {order.deliveryAddress}
              {order.contactPhone && <><br />Phone: {order.contactPhone}</>}
            </>
          ) : (
            STORE_ADDRESS
          )}
        </p>
      </Card>
      <Card className="p-4">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <h3 className="font-semibold text-upsa-blue-900">Payment</h3>
          <PaymentStatusBadge status={order.payment.status} />
        </div>
        <p className="text-sm text-muted">
          {PAY_LABEL[order.payment.method]}
          {order.payment.network && <> · {order.payment.network}</>}
          {order.payment.momoNumberMasked && <> · {order.payment.momoNumberMasked}</>}
          {order.payment.reference && <><br />Ref: <span className="font-mono">{order.payment.reference}</span></>}
          {order.payment.status === 'refunded' && <><br /><strong className="text-ink">Refund issued (demo)</strong></>}
        </p>
      </Card>
    </div>
  );
}
