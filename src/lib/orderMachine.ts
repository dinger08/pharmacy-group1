import type { Medicine, Order, OrderStatus, Prescription, Role, StatusEvent } from '../types';
import { restoreStock } from './stock';

export type Actor = Role;

interface Rule {
  to: OrderStatus;
  actors: Actor[];
  fulfilment?: 'delivery' | 'pickup';
}

export const TRANSITIONS: Record<OrderStatus, Rule[]> = {
  PENDING_REVIEW: [
    { to: 'CONFIRMED', actors: ['pharmacist'] },
    { to: 'REJECTED', actors: ['pharmacist'] },
    { to: 'CANCELLED', actors: ['customer'] },
  ],
  REJECTED: [
    { to: 'PENDING_REVIEW', actors: ['customer'] },
    { to: 'CANCELLED', actors: ['customer', 'pharmacist'] },
  ],
  CONFIRMED: [
    { to: 'PACKED', actors: ['pharmacist'] },
    { to: 'CANCELLED', actors: ['customer', 'pharmacist'] },
  ],
  PACKED: [
    { to: 'OUT_FOR_DELIVERY', actors: ['pharmacist'], fulfilment: 'delivery' },
    { to: 'READY_FOR_PICKUP', actors: ['pharmacist'], fulfilment: 'pickup' },
  ],
  OUT_FOR_DELIVERY: [{ to: 'COMPLETED', actors: ['pharmacist'] }],
  READY_FOR_PICKUP: [{ to: 'COMPLETED', actors: ['pharmacist'] }],
  COMPLETED: [],
  CANCELLED: [],
};

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_REVIEW: 'Pending review',
  REJECTED: 'Prescription rejected',
  CONFIRMED: 'Confirmed',
  PACKED: 'Packed',
  OUT_FOR_DELIVERY: 'Out for delivery',
  READY_FOR_PICKUP: 'Ready for pickup',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export const REJECTION_REASONS = [
  'Image unclear',
  'Prescription expired',
  "Medicine/strength doesn't match",
  'Missing prescriber details',
  'Other',
] as const;

export class InvalidTransitionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidTransitionError';
  }
}

export function isTerminal(status: OrderStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

function findRule(order: Pick<Order, 'status' | 'fulfilment'>, to: OrderStatus, actor: Actor): Rule | undefined {
  return TRANSITIONS[order.status].find(
    (r) => r.to === to && r.actors.includes(actor) && (!r.fulfilment || r.fulfilment === order.fulfilment),
  );
}

export function canTransition(order: Pick<Order, 'status' | 'fulfilment'>, to: OrderStatus, actor: Actor): boolean {
  return findRule(order, to, actor) !== undefined;
}

/** The statuses this actor may move the order to next (drives the action buttons). */
export function nextStatuses(order: Pick<Order, 'status' | 'fulfilment'>, actor: Actor): OrderStatus[] {
  return TRANSITIONS[order.status]
    .filter((r) => r.actors.includes(actor) && (!r.fulfilment || r.fulfilment === order.fulfilment))
    .map((r) => r.to);
}

export interface TransitionContext {
  actor: Actor;
  at?: string;
  note?: string;
  /** Required to complete a pickup order. */
  pickupCode?: string;
  /** Required when rejecting. */
  rejectionReason?: string;
  /** Required when a customer re-uploads after rejection. */
  prescription?: Prescription;
}

export interface TransitionResult {
  order: Order;
  medicines: Medicine[];
}

const DEFAULT_NOTES: Partial<Record<OrderStatus, string>> = {
  CONFIRMED: 'Prescription approved',
  PACKED: 'Order packed',
  OUT_FOR_DELIVERY: 'Handed to rider',
  READY_FOR_PICKUP: 'Ready at the counter',
  COMPLETED: 'Order completed',
};

/**
 * Apply a status change. Pure: returns new order + medicines arrays.
 * Throws InvalidTransitionError for anything the state machine doesn't allow.
 */
export function transitionOrder(
  order: Order,
  to: OrderStatus,
  ctx: TransitionContext,
  medicines: Medicine[],
): TransitionResult {
  if (!findRule(order, to, ctx.actor)) {
    throw new InvalidTransitionError(`${ctx.actor} cannot move order ${order.id} from ${order.status} to ${to}`);
  }

  const at = ctx.at ?? new Date().toISOString();
  let next: Order = { ...order, payment: { ...order.payment }, status: to };
  let meds = medicines;
  let note = ctx.note;

  if (to === 'REJECTED') {
    const reason = ctx.rejectionReason?.trim();
    if (!reason) throw new InvalidTransitionError('A rejection reason is required');
    next.rejectionReason = reason;
    note = note ?? `Prescription rejected: ${reason}`;
  }

  if (order.status === 'REJECTED' && to === 'PENDING_REVIEW') {
    if (!ctx.prescription) throw new InvalidTransitionError('A new prescription is required to resubmit');
    next.prescription = ctx.prescription;
    note = note ?? 'New prescription uploaded';
  }

  if (to === 'CONFIRMED' && order.status === 'PENDING_REVIEW') {
    next.rejectionReason = undefined;
  }

  if (to === 'COMPLETED' && order.status === 'READY_FOR_PICKUP') {
    const given = ctx.pickupCode?.trim().toUpperCase();
    if (!given || given !== order.pickupCode?.toUpperCase()) {
      throw new InvalidTransitionError('Pickup code does not match');
    }
  }

  if (to === 'COMPLETED' && order.payment.method === 'cash') {
    next.payment.status = 'paid';
  }

  if (to === 'CANCELLED') {
    meds = restoreStock(medicines, order.lines);
    if (order.payment.method !== 'cash' && order.payment.status === 'paid') {
      next.payment.status = 'refunded';
      note = note ?? 'Order cancelled. Refund issued (demo)';
    }
    note = note ?? 'Order cancelled';
  }

  const event: StatusEvent = { status: to, at, by: ctx.actor, note: note ?? DEFAULT_NOTES[to] };
  next = { ...next, history: [...order.history, event] };
  return { order: next, medicines: meds };
}

/** Steps shown in the timeline for an order's fulfilment method (happy path). */
export function timelineSteps(order: Pick<Order, 'fulfilment' | 'lines'>): OrderStatus[] {
  const hasRx = order.lines.some((l) => l.requiresPrescription);
  const steps: OrderStatus[] = hasRx ? ['PENDING_REVIEW', 'CONFIRMED', 'PACKED'] : ['CONFIRMED', 'PACKED'];
  steps.push(order.fulfilment === 'delivery' ? 'OUT_FOR_DELIVERY' : 'READY_FOR_PICKUP', 'COMPLETED');
  return steps;
}

export function isActive(status: OrderStatus): boolean {
  return status !== 'COMPLETED' && status !== 'CANCELLED';
}
