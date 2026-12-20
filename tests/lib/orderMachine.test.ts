import { canTransition, InvalidTransitionError, nextStatuses, timelineSteps, transitionOrder, TRANSITIONS } from '../../src/lib/orderMachine';
import type { OrderStatus, Prescription } from '../../src/types';
import { NOW, med, order } from '../fixtures';

const meds = [med({ id: 'm1', stock: 10 })];
const rx: Prescription = { imageDataUrl: 'data:image/jpeg;base64,AAAA', fileName: 'rx.jpg', uploadedAt: NOW.toISOString() };
const at = NOW.toISOString();

describe('order state machine', () => {
  const valid: [OrderStatus, OrderStatus, 'customer' | 'pharmacist', 'delivery' | 'pickup'][] = [
    ['PENDING_REVIEW', 'CONFIRMED', 'pharmacist', 'delivery'],
    ['PENDING_REVIEW', 'REJECTED', 'pharmacist', 'delivery'],
    ['PENDING_REVIEW', 'CANCELLED', 'customer', 'delivery'],
    ['REJECTED', 'PENDING_REVIEW', 'customer', 'delivery'],
    ['REJECTED', 'CANCELLED', 'customer', 'delivery'],
    ['REJECTED', 'CANCELLED', 'pharmacist', 'delivery'],
    ['CONFIRMED', 'PACKED', 'pharmacist', 'delivery'],
    ['CONFIRMED', 'CANCELLED', 'customer', 'delivery'],
    ['CONFIRMED', 'CANCELLED', 'pharmacist', 'delivery'],
    ['PACKED', 'OUT_FOR_DELIVERY', 'pharmacist', 'delivery'],
    ['PACKED', 'READY_FOR_PICKUP', 'pharmacist', 'pickup'],
    ['OUT_FOR_DELIVERY', 'COMPLETED', 'pharmacist', 'delivery'],
    ['READY_FOR_PICKUP', 'COMPLETED', 'pharmacist', 'pickup'],
  ];

  it.each(valid)('%s → %s by %s (%s)', (from, to, actor, fulfilment) => {
    const o = order({ status: from, fulfilment, pickupCode: 'ABC234' });
    const r = transitionOrder(o, to, { actor, at, rejectionReason: 'Image unclear', prescription: rx, pickupCode: 'abc234' }, meds);
    expect(r.order.status).toBe(to);
    expect(r.order.history).toHaveLength(o.history.length + 1);
    expect(r.order.history.at(-1)).toMatchObject({ status: to, by: actor, at });
  });

  it('covers every rule in the table', () => {
    const count = Object.values(TRANSITIONS).reduce((s, rules) => s + rules.reduce((n, r) => n + r.actors.length, 0), 0);
    expect(valid.length).toBe(count);
  });

  it('throws on invalid transitions', () => {
    const bad: [OrderStatus, OrderStatus, 'customer' | 'pharmacist'][] = [
      ['PENDING_REVIEW', 'PACKED', 'pharmacist'],
      ['PENDING_REVIEW', 'CONFIRMED', 'customer'],
      ['PENDING_REVIEW', 'CANCELLED', 'pharmacist'],
      ['CONFIRMED', 'COMPLETED', 'pharmacist'],
      ['PACKED', 'CANCELLED', 'customer'],
      ['PACKED', 'CANCELLED', 'pharmacist'],
      ['COMPLETED', 'CANCELLED', 'pharmacist'],
      ['CANCELLED', 'CONFIRMED', 'pharmacist'],
      ['OUT_FOR_DELIVERY', 'COMPLETED', 'customer'],
    ];
    for (const [from, to, actor] of bad) {
      expect(() => transitionOrder(order({ status: from }), to, { actor }, meds)).toThrow(InvalidTransitionError);
    }
  });

  it('branches on fulfilment method', () => {
    const d = order({ status: 'PACKED', fulfilment: 'delivery' });
    const p = order({ status: 'PACKED', fulfilment: 'pickup', pickupCode: 'XYZ789' });
    expect(nextStatuses(d, 'pharmacist')).toEqual(['OUT_FOR_DELIVERY']);
    expect(nextStatuses(p, 'pharmacist')).toEqual(['READY_FOR_PICKUP']);
    expect(canTransition(d, 'READY_FOR_PICKUP', 'pharmacist')).toBe(false);
    expect(() => transitionOrder(p, 'OUT_FOR_DELIVERY', { actor: 'pharmacist' }, meds)).toThrow(InvalidTransitionError);
  });

  it('only offers valid next actions per actor', () => {
    expect(nextStatuses(order({ status: 'CONFIRMED' }), 'customer')).toEqual(['CANCELLED']);
    expect(nextStatuses(order({ status: 'PACKED' }), 'customer')).toEqual([]);
    expect(nextStatuses(order({ status: 'COMPLETED' }), 'pharmacist')).toEqual([]);
  });

  it('restores stock on cancel and refunds MoMo/card payments', () => {
    const o = order({ status: 'CONFIRMED', payment: { method: 'momo', status: 'paid' } });
    const r = transitionOrder(o, 'CANCELLED', { actor: 'customer' }, meds);
    expect(r.medicines[0].stock).toBe(12);
    expect(r.order.payment.status).toBe('refunded');
    expect(o.payment.status).toBe('paid'); // pure

    const card = transitionOrder(order({ status: 'REJECTED', payment: { method: 'card', status: 'paid' } }), 'CANCELLED', { actor: 'pharmacist' }, meds);
    expect(card.order.payment.status).toBe('refunded');
  });

  it('cancelled cash orders stay unpaid', () => {
    const r = transitionOrder(order({ status: 'CONFIRMED', payment: { method: 'cash', status: 'unpaid' } }), 'CANCELLED', { actor: 'customer' }, meds);
    expect(r.order.payment.status).toBe('unpaid');
  });

  it('marks cash as paid on completion', () => {
    const r = transitionOrder(order({ status: 'OUT_FOR_DELIVERY', payment: { method: 'cash', status: 'unpaid' } }), 'COMPLETED', { actor: 'pharmacist' }, meds);
    expect(r.order.payment.status).toBe('paid');
    expect(r.medicines).toBe(meds); // no stock change
  });

  it('requires the matching pickup code to complete a pickup order', () => {
    const o = order({ status: 'READY_FOR_PICKUP', fulfilment: 'pickup', pickupCode: 'K7P2QM' });
    expect(() => transitionOrder(o, 'COMPLETED', { actor: 'pharmacist' }, meds)).toThrow(/Pickup code/);
    expect(() => transitionOrder(o, 'COMPLETED', { actor: 'pharmacist', pickupCode: 'WRONG1' }, meds)).toThrow(/Pickup code/);
    expect(transitionOrder(o, 'COMPLETED', { actor: 'pharmacist', pickupCode: ' k7p2qm ' }, meds).order.status).toBe('COMPLETED');
  });

  it('requires a reason to reject and stores it', () => {
    const o = order({ status: 'PENDING_REVIEW' });
    expect(() => transitionOrder(o, 'REJECTED', { actor: 'pharmacist' }, meds)).toThrow(/reason/);
    const r = transitionOrder(o, 'REJECTED', { actor: 'pharmacist', rejectionReason: 'Prescription expired' }, meds);
    expect(r.order.rejectionReason).toBe('Prescription expired');
  });

  it('requires a new prescription to resubmit after rejection', () => {
    const o = order({ status: 'REJECTED', rejectionReason: 'Image unclear' });
    expect(() => transitionOrder(o, 'PENDING_REVIEW', { actor: 'customer' }, meds)).toThrow(/prescription/);
    const r = transitionOrder(o, 'PENDING_REVIEW', { actor: 'customer', prescription: rx }, meds);
    expect(r.order.prescription).toBe(rx);
    const approved = transitionOrder(r.order, 'CONFIRMED', { actor: 'pharmacist' }, meds);
    expect(approved.order.rejectionReason).toBeUndefined();
    expect(approved.order.history.at(-1)?.note).toBe('Prescription approved');
  });

  it('builds timeline steps per fulfilment', () => {
    expect(timelineSteps(order({ fulfilment: 'pickup' }))).toEqual(['CONFIRMED', 'PACKED', 'READY_FOR_PICKUP', 'COMPLETED']);
    const rxOrder = order({ lines: [{ medicineId: 'x', nameSnapshot: 'x', unitPricePesewas: 1, qty: 1, requiresPrescription: true }] });
    expect(timelineSteps(rxOrder)).toEqual(['PENDING_REVIEW', 'CONFIRMED', 'PACKED', 'OUT_FOR_DELIVERY', 'COMPLETED']);
  });
});
