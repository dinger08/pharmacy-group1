import clsx from 'clsx';
import type { ReactNode } from 'react';
import type { BookingStatus, OrderStatus, PaymentStatus } from '../../types';
import { STATUS_LABEL } from '../../lib/orderMachine';
import { BOOKING_STATUS_LABEL } from '../../lib/bookings';

export type BadgeTone = 'blue' | 'gold' | 'red' | 'green' | 'amber' | 'grey';

const tones: Record<BadgeTone, string> = {
  blue: 'bg-upsa-blue-100 text-upsa-blue-900',
  gold: 'bg-upsa-gold-100 text-upsa-blue-900 ring-1 ring-upsa-gold-500/60',
  red: 'bg-red-50 text-rx-red ring-1 ring-rx-red/30',
  green: 'bg-green-50 text-otc-green ring-1 ring-otc-green/30',
  amber: 'bg-amber-50 text-warn-amber ring-1 ring-warn-amber/30',
  grey: 'bg-slate-100 text-slate-700',
};

export function Badge({ tone = 'blue', children, className }: { tone?: BadgeTone; children: ReactNode; className?: string }) {
  return (
    <span className={clsx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', tones[tone], className)}>
      {children}
    </span>
  );
}

export function RxBadge({ rx, className }: { rx: boolean; className?: string }) {
  return rx ? (
    <span className={clsx('inline-flex items-center rounded-full bg-rx-red px-2.5 py-0.5 text-xs font-bold text-white', className)} title="Prescription only">
      Rx
    </span>
  ) : (
    <span className={clsx('inline-flex items-center rounded-full bg-otc-green px-2.5 py-0.5 text-xs font-bold text-white', className)} title="Over the counter">
      OTC
    </span>
  );
}

const orderTone: Record<OrderStatus, BadgeTone> = {
  PENDING_REVIEW: 'gold',
  REJECTED: 'red',
  CONFIRMED: 'blue',
  PACKED: 'blue',
  OUT_FOR_DELIVERY: 'blue',
  READY_FOR_PICKUP: 'blue',
  COMPLETED: 'green',
  CANCELLED: 'grey',
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={orderTone[status]}>{STATUS_LABEL[status]}</Badge>;
}

const payTone: Record<PaymentStatus, BadgeTone> = { unpaid: 'amber', paid: 'green', refunded: 'grey' };
const payLabel: Record<PaymentStatus, string> = { unpaid: 'Unpaid', paid: 'Paid', refunded: 'Refunded (demo)' };
export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <Badge tone={payTone[status]}>{payLabel[status]}</Badge>;
}

const bookingTone: Record<BookingStatus, BadgeTone> = { BOOKED: 'gold', CONFIRMED: 'blue', COMPLETED: 'green', CANCELLED: 'grey', NO_SHOW: 'red' };
export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return <Badge tone={bookingTone[status]}>{BOOKING_STATUS_LABEL[status]}</Badge>;
}
