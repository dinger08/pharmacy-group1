/**
 * Builds the initial app state from the JSON seed files.
 *
 * Date assumption: seed dates are computed relative to the moment the app first loads
 * (or when demo data is reset), so charts always show "the last 14 days" and the expiry
 * alerts always have something to show. Other medicines expire in 2027–2030.
 */
import type { Booking, Category, DeliveryZone, Medicine, Order, OrderStatus, PharmacyService, StatusEvent, User } from '../types';
import categoriesJson from './categories.json';
import medicinesJson from './medicines.json';
import servicesJson from './services.json';
import zonesJson from './deliveryZones.json';
import usersJson from './demoUsers.json';
import ordersJson from './demoOrders.json';
import bookingsJson from './demoBookings.json';
import sampleRx1 from '../assets/sample-rx-1.png';
import sampleRx2 from '../assets/sample-rx-2.png';
import { addDays, dayKey, DAY_MS, HOUR_MS, MINUTE_MS, startOfDay } from '../lib/dates';
import { deliveryFee } from '../lib/delivery';
import { maskPhone } from '../lib/phone';

export const categories = categoriesJson as Category[];
export const services = servicesJson as PharmacyService[];
export const deliveryZones = zonesJson as DeliveryZone[];
export const demoUsers = usersJson as User[];

/** Medicines whose expiry is set relative to first load (days from today; negative = already expired). */
export const RELATIVE_EXPIRY_DAYS: Record<string, number> = {
  'ors-sachets': 40,
  'vitamin-c-1000': 60,
  'benylin-chesty': 75,
  'mag-trisilicate': -10,
};

export function seedMedicines(now: Date = new Date()): Medicine[] {
  return (medicinesJson as Medicine[]).map((m) => {
    const rel = RELATIVE_EXPIRY_DAYS[m.id];
    return rel === undefined ? { ...m } : { ...m, expiryDate: dayKey(addDays(now, rel)) };
  });
}

interface SeedOrder {
  seq: number;
  userId: string;
  daysAgo: number;
  hour: number;
  minutesAgo?: number;
  fulfilment: 'delivery' | 'pickup';
  deliveryZoneId?: string;
  deliveryAddress?: string;
  payment: { method: 'momo' | 'card' | 'cash'; network?: 'MTN' | 'Telecel' | 'AirtelTigo'; number?: string };
  status: OrderStatus;
  rx?: boolean;
  rxImage?: 1 | 2;
  doctorName?: string;
  notes?: string;
  lines: { medicineId: string; qty: number }[];
}

const RX_IMAGES = { 1: sampleRx1, 2: sampleRx2 } as const;
const PICKUP_CODES = ['K7P2QM', 'H4TZ9W', 'R8XN3B', 'M2VQ6D'];

function pathTo(status: OrderStatus, rx: boolean, fulfilment: 'delivery' | 'pickup'): OrderStatus[] {
  const start: OrderStatus[] = rx ? ['PENDING_REVIEW', 'CONFIRMED'] : ['CONFIRMED'];
  const tail: OrderStatus[] = ['PACKED', fulfilment === 'delivery' ? 'OUT_FOR_DELIVERY' : 'READY_FOR_PICKUP', 'COMPLETED'];
  if (status === 'PENDING_REVIEW') return ['PENDING_REVIEW'];
  if (status === 'REJECTED') return ['PENDING_REVIEW', 'REJECTED'];
  if (status === 'CANCELLED') return [...start, 'CANCELLED'];
  const full = [...start, ...tail];
  return full.slice(0, full.indexOf(status) + 1);
}

export function seedOrders(medicines: Medicine[], now: Date = new Date()): Order[] {
  const byId = new Map(medicines.map((m) => [m.id, m]));
  const today = startOfDay(now).getTime();
  let pickupIdx = 0;

  return (ordersJson.orders as SeedOrder[]).map((s) => {
    let created = s.minutesAgo != null ? now.getTime() - s.minutesAgo * MINUTE_MS : today - s.daysAgo * DAY_MS + s.hour * HOUR_MS;
    if (created > now.getTime()) created = now.getTime() - 30 * MINUTE_MS;
    const createdAt = new Date(created);

    const lines = s.lines.map((l) => {
      const m = byId.get(l.medicineId)!;
      return {
        medicineId: m.id,
        nameSnapshot: `${m.brandName} ${m.strength}`,
        unitPricePesewas: m.pricePesewas,
        qty: l.qty,
        requiresPrescription: m.requiresPrescription,
      };
    });
    const subtotal = lines.reduce((a, l) => a + l.unitPricePesewas * l.qty, 0);
    const zone = deliveryZones.find((z) => z.id === s.deliveryZoneId);
    const fee = deliveryFee(s.fulfilment, zone, subtotal);
    const rx = lines.some((l) => l.requiresPrescription);

    const steps = pathTo(s.status, rx, s.fulfilment);
    const stepGap = Math.min(3 * HOUR_MS, (now.getTime() - created) / (steps.length + 1));
    const history: StatusEvent[] = steps.map((st, i) => ({
      status: st,
      at: new Date(created + i * stepGap).toISOString(),
      by: i === 0 ? 'system' : st === 'CANCELLED' ? 'customer' : 'pharmacist',
      note:
        i === 0
          ? st === 'PENDING_REVIEW' ? 'Order placed. Waiting for prescription review' : 'Order placed'
          : st === 'CONFIRMED' && rx ? 'Prescription approved'
          : st === 'CANCELLED' ? 'Cancelled by customer. Refund issued (demo)'
          : undefined,
    }));

    const cash = s.payment.method === 'cash';
    const paymentStatus = s.status === 'CANCELLED' ? (cash ? 'unpaid' : 'refunded') : cash ? (s.status === 'COMPLETED' ? 'paid' : 'unpaid') : 'paid';

    const order: Order = {
      id: `G1-${dayKey(createdAt).slice(2).replace(/-/g, '')}-${String(4000 + s.seq * 37).padStart(4, '0')}`,
      userId: s.userId,
      lines,
      fulfilment: s.fulfilment,
      deliveryZoneId: s.deliveryZoneId,
      deliveryAddress: s.deliveryAddress,
      pickupCode: s.fulfilment === 'pickup' ? PICKUP_CODES[pickupIdx++ % PICKUP_CODES.length] : undefined,
      subtotalPesewas: subtotal,
      deliveryFeePesewas: fee,
      totalPesewas: subtotal + fee,
      payment: {
        method: s.payment.method,
        status: paymentStatus,
        network: s.payment.network,
        momoNumberMasked: s.payment.number ? maskPhone(s.payment.number) : undefined,
        reference: cash ? undefined : `DEMO-SEED${String(s.seq).padStart(3, '0')}`,
      },
      status: s.status,
      history,
      createdAt: createdAt.toISOString(),
    };
    if (rx) {
      order.prescription = {
        imageDataUrl: RX_IMAGES[s.rxImage ?? (((s.seq % 2) + 1) as 1 | 2)],
        fileName: `sample-rx-${s.rxImage ?? (s.seq % 2) + 1}.png`,
        uploadedAt: createdAt.toISOString(),
        doctorName: s.doctorName,
        notes: s.notes,
      };
    }
    return order;
  });
}

interface SeedBooking {
  seq: number;
  userId: string;
  serviceId: string;
  dayOffset: number;
  time: string;
  mode: 'in-store' | 'phone';
  status: Booking['status'];
  notes?: string;
}

export function seedBookings(now: Date = new Date()): Booking[] {
  const today = startOfDay(now);
  return (bookingsJson.bookings as SeedBooking[]).map((s) => {
    const svc = services.find((x) => x.id === s.serviceId)!;
    const [h, m] = s.time.split(':').map(Number);
    const start = new Date(addDays(today, s.dayOffset).getTime() + h * HOUR_MS + m * MINUTE_MS);
    return {
      id: `bk-seed-${s.seq}`,
      userId: s.userId,
      serviceId: s.serviceId,
      start: start.toISOString(),
      end: new Date(start.getTime() + svc.durationMin * MINUTE_MS).toISOString(),
      mode: s.mode,
      notes: s.notes,
      status: s.status,
      createdAt: new Date(Math.min(start.getTime(), now.getTime()) - 2 * DAY_MS).toISOString(),
    };
  });
}
