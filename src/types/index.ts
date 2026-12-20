export type Role = 'customer' | 'pharmacist';

export interface User {
  id: string;
  role: Role;
  name: string;
  email: string;
  phone: string; // Ghana format 0XXXXXXXXX
  createdAt: string;
}

export interface Category {
  id: string; // slug, e.g. 'pain-fever'
  name: string;
  icon: string; // lucide icon name
}

export type DosageForm =
  | 'tablet'
  | 'capsule'
  | 'syrup'
  | 'suspension'
  | 'cream'
  | 'ointment'
  | 'drops'
  | 'injection'
  | 'inhaler'
  | 'sachet'
  | 'device';

export interface Medicine {
  id: string;
  brandName: string;
  genericName: string;
  strength: string;
  form: DosageForm;
  packSize: string;
  categoryId: string;
  requiresPrescription: boolean;
  pricePesewas: number;
  stock: number;
  lowStockThreshold: number; // default 10
  expiryDate: string; // ISO date
  manufacturer: string;
  imageUrl?: string; // optional; falls back to a generated placeholder tile
  uses: string[];
  dosageGuide: string; // general, label-style only
  sideEffects: string[];
  warnings: string[];
  symptomTags: string[];
  alternativeIds: string[];
  maxQtyPerOrder?: number;
  active: boolean;
}

export interface CartItem {
  medicineId: string;
  qty: number;
}

export type FulfilmentMethod = 'delivery' | 'pickup';
export type PaymentMethod = 'momo' | 'card' | 'cash';
export type MoMoNetwork = 'MTN' | 'Telecel' | 'AirtelTigo';
export type PaymentStatus = 'unpaid' | 'paid' | 'refunded';

export type OrderStatus =
  | 'PENDING_REVIEW'
  | 'REJECTED'
  | 'CONFIRMED'
  | 'PACKED'
  | 'OUT_FOR_DELIVERY'
  | 'READY_FOR_PICKUP'
  | 'COMPLETED'
  | 'CANCELLED';

export interface OrderLine {
  medicineId: string;
  nameSnapshot: string;
  unitPricePesewas: number;
  qty: number;
  requiresPrescription: boolean;
}

export interface Prescription {
  imageDataUrl: string;
  fileName: string;
  uploadedAt: string;
  doctorName?: string;
  notes?: string;
}

export interface StatusEvent {
  status: OrderStatus;
  at: string;
  by: Role | 'system';
  note?: string;
}

export interface Order {
  id: string;
  userId: string;
  lines: OrderLine[];
  fulfilment: FulfilmentMethod;
  deliveryZoneId?: string;
  deliveryAddress?: string;
  /** Added field: contact phone captured at checkout for delivery orders. */
  contactPhone?: string;
  pickupCode?: string;
  subtotalPesewas: number;
  deliveryFeePesewas: number;
  totalPesewas: number;
  payment: {
    method: PaymentMethod;
    status: PaymentStatus;
    network?: MoMoNetwork;
    momoNumberMasked?: string;
    reference?: string;
  };
  prescription?: Prescription;
  rejectionReason?: string;
  status: OrderStatus;
  history: StatusEvent[];
  createdAt: string;
}

export type ServiceKind = 'consultation' | 'health-check';

export interface PharmacyService {
  id: string;
  kind: ServiceKind;
  name: string;
  description: string;
  durationMin: number;
  pricePesewas: number;
  icon: string;
}

export type BookingStatus = 'BOOKED' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';

export interface Booking {
  id: string;
  userId: string;
  serviceId: string;
  start: string;
  end: string;
  mode: 'in-store' | 'phone';
  notes?: string;
  status: BookingStatus;
  createdAt: string;
}

export interface DeliveryZone {
  id: string;
  name: string;
  feePesewas: number;
  etaText: string;
}
