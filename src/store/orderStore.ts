import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { CartItem, FulfilmentMethod, MoMoNetwork, Order, OrderLine, OrderStatus, PaymentMethod, Prescription, StatusEvent } from '../types';
import { deliveryZones, seedMedicines, seedOrders } from '../data/seed';
import { revalidateCart } from '../lib/cart';
import { deliveryFee } from '../lib/delivery';
import { generateOrderId, generatePickupCode, paymentReference } from '../lib/ids';
import { transitionOrder, type TransitionContext } from '../lib/orderMachine';
import { maskPhone } from '../lib/phone';
import { reserveStock } from '../lib/stock';
import { consumeWriteFailure, safeStorage, SCHEMA_VERSION } from '../lib/storage';
import { useCatalogueStore } from './catalogueStore';

export interface PlaceOrderInput {
  userId: string;
  items: CartItem[];
  fulfilment: FulfilmentMethod;
  deliveryZoneId?: string;
  deliveryAddress?: string;
  contactPhone?: string;
  payment: { method: PaymentMethod; network?: MoMoNetwork; momoNumber?: string };
  prescription?: Prescription;
}

export class StorageFullError extends Error {
  constructor() {
    super('Browser storage is full, so the order could not be saved. Try a smaller prescription photo, or reset demo data.');
    this.name = 'StorageFullError';
  }
}

interface OrderState {
  orders: Order[];
  placeOrder: (input: PlaceOrderInput) => Order;
  transition: (orderId: string, to: OrderStatus, ctx: TransitionContext) => Order;
}

export const useOrderStore = create<OrderState>()(
  persist(
    (set, get) => ({
      orders: seedOrders(seedMedicines()),

      placeOrder: (input) => {
        const catalogue = useCatalogueStore.getState();
        const meds = catalogue.medicines;
        const now = new Date();

        const check = revalidateCart(input.items, meds, now);
        if (check.changes.length > 0) throw new Error(`Your cart changed: ${check.changes.join(' ')}`);
        if (check.items.length === 0) throw new Error('Your cart is empty.');

        const byId = new Map(meds.map((m) => [m.id, m]));
        const lines: OrderLine[] = check.items.map((i) => {
          const m = byId.get(i.medicineId)!;
          return { medicineId: m.id, nameSnapshot: `${m.brandName} ${m.strength}`, unitPricePesewas: m.pricePesewas, qty: i.qty, requiresPrescription: m.requiresPrescription };
        });
        const hasRx = lines.some((l) => l.requiresPrescription);
        if (hasRx && !input.prescription) throw new Error('A prescription is required for prescription-only medicines.');

        const subtotal = lines.reduce((s, l) => s + l.unitPricePesewas * l.qty, 0);
        const zone = deliveryZones.find((z) => z.id === input.deliveryZoneId);
        const fee = deliveryFee(input.fulfilment, zone, subtotal);
        const newMeds = reserveStock(meds, lines);

        const status: OrderStatus = hasRx ? 'PENDING_REVIEW' : 'CONFIRMED';
        const cash = input.payment.method === 'cash';
        const first: StatusEvent = {
          status,
          at: now.toISOString(),
          by: 'system',
          note: hasRx ? 'Order placed. Waiting for prescription review' : 'Order placed',
        };
        const order: Order = {
          id: generateOrderId(now, get().orders.map((o) => o.id)),
          userId: input.userId,
          lines,
          fulfilment: input.fulfilment,
          deliveryZoneId: input.fulfilment === 'delivery' ? input.deliveryZoneId : undefined,
          deliveryAddress: input.fulfilment === 'delivery' ? input.deliveryAddress?.trim() : undefined,
          contactPhone: input.contactPhone,
          pickupCode: input.fulfilment === 'pickup' ? generatePickupCode() : undefined,
          subtotalPesewas: subtotal,
          deliveryFeePesewas: fee,
          totalPesewas: subtotal + fee,
          payment: {
            method: input.payment.method,
            status: cash ? 'unpaid' : 'paid',
            network: input.payment.method === 'momo' ? input.payment.network : undefined,
            momoNumberMasked: input.payment.method === 'momo' && input.payment.momoNumber ? maskPhone(input.payment.momoNumber) : undefined,
            reference: cash ? undefined : paymentReference(),
          },
          prescription: input.prescription,
          status,
          history: [first],
          createdAt: now.toISOString(),
        };

        const prevOrders = get().orders;
        consumeWriteFailure();
        set({ orders: [order, ...prevOrders] });
        if (consumeWriteFailure()) {
          set({ orders: prevOrders });
          throw new StorageFullError();
        }
        catalogue.replaceMedicines(newMeds);
        return order;
      },

      transition: (orderId, to, ctx) => {
        const order = get().orders.find((o) => o.id === orderId);
        if (!order) throw new Error('Order not found');
        const catalogue = useCatalogueStore.getState();
        const r = transitionOrder(order, to, ctx, catalogue.medicines);
        const prevOrders = get().orders;
        consumeWriteFailure();
        set({ orders: prevOrders.map((o) => (o.id === orderId ? r.order : o)) });
        if (consumeWriteFailure()) {
          set({ orders: prevOrders });
          throw new StorageFullError();
        }
        if (r.medicines !== catalogue.medicines) catalogue.replaceMedicines(r.medicines);
        return r.order;
      },
    }),
    { name: 'group1:orders', version: SCHEMA_VERSION, storage: createJSONStorage(() => safeStorage) },
  ),
);
