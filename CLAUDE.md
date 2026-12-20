# CLAUDE.md — Group 1 Pharmacy Web App (React)

> Build instructions for Claude Code. Read this whole file before writing any code.
> Every decision below has already been made with the team. Do not change one unless it is impossible to build; if so, stop and ask.

---

## 0. Project summary

**Group 1 Pharmacy** is a **course project / academic demo**. It is a pharmacy website where customers browse and order medicines, upload prescriptions for prescription-only (Rx) items, and book pharmacy services. A pharmacist uses an admin dashboard to review prescriptions, manage orders and stock, and run the bookings calendar.

- **No real backend, money or patient data.** Everything runs in the browser using JSON seed data and `localStorage`.
- Theme: **UPSA-inspired blue and gold**. Site name: **"Group 1"** (also written as "Group 1 Pharmacy").
- The home page **must end with the Group 1 Members table** (section 9).
- Show a persistent disclaimer: *"Academic demo project. Not a real pharmacy. Do not use for medical decisions. No real payments are processed."*

### Decisions at a glance

| Area | Decision |
|---|---|
| Purpose | Course project / demo |
| Data | Frontend only: JSON seed data + `localStorage` (Zustand `persist`) |
| Roles | Customer + Pharmacist (admin) |
| Rx handling | Prescription image upload at checkout → order is `PENDING_REVIEW` until the pharmacist approves or rejects it with a reason |
| Services | Pharmacist consultation booking + health-check booking |
| Fulfilment | Delivery (fee by Accra zone) **or** free in-store pickup |
| Payment | Simulated: Mobile Money (MTN / Telecel / AirtelTigo), demo card, cash on delivery/pickup |
| Medicine page | Full clinical card |
| Browsing | Search (brand / generic / symptom) + category chips + filters + sort |
| Admin | Rx review queue, order management, inventory + stock/expiry alerts, bookings calendar, sales stats |
| Stack | Vite + React 18 + TypeScript + Tailwind CSS + React Router + Zustand + Recharts |
| Branding | "Group 1", UPSA-themed blue and gold |
| Home page | Header → Services strip → Group 1 Members table → Footer |
| Seed data | ~40 medicines across 8 categories, prices in GH₵ |
| Deploy | Vercel (SPA rewrites) |
| Quality bar | Vitest unit tests for core logic + ESLint + `tsc` clean + mobile-responsive |

---

## 1. Hard rules for Claude Code

1. **No backend, no external APIs, no API keys.** Do not add Supabase, Firebase, Express or Paystack.
2. **Never collect or store real payment data.** The card form is visibly labelled DEMO. It accepts only the test number `4242 4242 4242 4242`, and no card number, expiry or CVV is ever written to state or `localStorage`.
3. **No real passwords.** Login uses demo accounts and quick-login buttons. A newly registered customer gets name, email and phone only, with no password field.
4. **Do not use the official UPSA logo or crest.** Use the colour palette only. Put an empty, clearly marked logo slot in the header (`src/assets/logo-placeholder.svg`, a simple "G1" monogram) so the team can swap in an approved logo themselves.
5. **Medical text is demo data.** Dosage text in the seed data must stay general and label-style (e.g. "Adults: as directed on the pack or by your pharmacist") and never be more specific than a standard OTC pack insert. Every product page shows: "Information is for demonstration only. Always follow your pharmacist's or doctor's advice."
6. Keep all business rules in **pure functions** under `src/lib/` so they can be unit-tested (section 12).
7. Use the TypeScript types in section 4 exactly; add fields only if needed and document them.
8. Currency is always displayed as `GH₵ 12.50` (2 decimals). Store money as **integer pesewas** to avoid float errors.
9. All dates are stored as ISO strings; display in `Africa/Accra` time with a readable format (e.g. `Sun, 20 Dec 2026, 10:30`).

---

## 2. Tech stack and setup

```bash
npm create vite@latest group1-pharmacy -- --template react-ts
cd group1-pharmacy
npm i react-router-dom zustand recharts clsx date-fns lucide-react
npm i -D tailwindcss @tailwindcss/vite vitest @testing-library/react @testing-library/jest-dom jsdom eslint prettier
```

- Tailwind v4 via `@tailwindcss/vite` (or v3 with `tailwind.config.ts` if v4 causes trouble; pick one and stay consistent).
- Icons: `lucide-react`.
- Charts: `recharts`.
- State: `zustand` with the `persist` middleware.
- Routing: `react-router-dom` v6+ with `createBrowserRouter`.
- Scripts in `package.json`: `dev`, `build`, `preview`, `test`, `lint`, `typecheck` (`tsc --noEmit`).

### Vercel
Add `vercel.json` so deep links work:

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

---

## 3. Folder structure

```
src/
  main.tsx
  App.tsx                 # router + layout
  routes/                 # one file per page (see section 6)
  components/
    layout/               # Header, Footer, DisclaimerBar, AdminLayout, ProtectedRoute
    ui/                   # Button, Badge, Input, Select, Modal, Toast, Table, EmptyState, Spinner
    catalogue/            # ProductCard, FilterPanel, CategoryChips, SearchBar, SortSelect
    product/              # ClinicalCard, AlternativesList, StockIndicator
    cart/                 # CartItem, CartSummary, RxNotice
    checkout/             # FulfilmentStep, RxUploadStep, PaymentStep, ReviewStep, MoMoModal
    orders/               # OrderStatusTimeline, OrderCard
    bookings/             # ServiceCard, SlotPicker, BookingCard
    admin/                # KpiCard, RxQueueItem, OrderTable, InventoryForm, BookingCalendar, Charts
    home/                 # ServicesStrip, MembersTable
  store/
    authStore.ts
    catalogueStore.ts     # medicines + categories (inventory edits persist here)
    cartStore.ts
    orderStore.ts
    bookingStore.ts
    uiStore.ts            # toasts
  lib/
    money.ts              # pesewas helpers, formatGHS
    search.ts             # search + filter + sort
    cart.ts               # totals, stock checks, Rx detection
    delivery.ts           # zone fees, free-delivery threshold
    orderMachine.ts       # status transitions + guards
    stock.ts              # reserve / restore stock, low-stock + expiry checks
    bookings.ts           # slot generation + clash detection
    phone.ts              # Ghana phone validation + network prefix check
    image.ts              # prescription image compression to data URL
    stats.ts              # chart aggregations
    storage.ts            # versioned localStorage helpers + reset
  data/
    categories.json
    medicines.json        # ~40 items
    services.json
    deliveryZones.json
    demoUsers.json
    demoOrders.json       # ~12 historical orders so charts have data
    demoBookings.json
    members.ts            # Group 1 members (section 9)
  types/index.ts
  styles/index.css
tests/                    # or colocated *.test.ts next to lib files
```

---

## 4. Data models (`src/types/index.ts`)

```ts
export type Role = 'customer' | 'pharmacist';

export interface User {
  id: string;
  role: Role;
  name: string;
  email: string;
  phone: string;           // Ghana format 0XXXXXXXXX
  createdAt: string;
}

export interface Category {
  id: string;              // slug, e.g. 'pain-fever'
  name: string;
  icon: string;            // lucide icon name
}

export type DosageForm = 'tablet' | 'capsule' | 'syrup' | 'suspension' | 'cream' | 'ointment' | 'drops' | 'injection' | 'inhaler' | 'sachet' | 'device';

export interface Medicine {
  id: string;
  brandName: string;       // e.g. 'Panadol'
  genericName: string;     // e.g. 'Paracetamol'
  strength: string;        // e.g. '500 mg'
  form: DosageForm;
  packSize: string;        // e.g. '24 tablets'
  categoryId: string;
  requiresPrescription: boolean;
  pricePesewas: number;
  stock: number;
  lowStockThreshold: number;   // default 10
  expiryDate: string;          // ISO date
  manufacturer: string;
  imageUrl?: string;           // optional; fall back to a coloured placeholder with the form icon
  uses: string[];
  dosageGuide: string;         // general, label-style only
  sideEffects: string[];
  warnings: string[];
  symptomTags: string[];       // used by search, e.g. ['headache','fever']
  alternativeIds: string[];    // generic alternatives (same genericName/strength, other brands)
  maxQtyPerOrder?: number;     // e.g. 2 for Rx items
  active: boolean;             // admin can hide without deleting
}

export interface CartItem { medicineId: string; qty: number; }

export type FulfilmentMethod = 'delivery' | 'pickup';
export type PaymentMethod = 'momo' | 'card' | 'cash';
export type MoMoNetwork = 'MTN' | 'Telecel' | 'AirtelTigo';
export type PaymentStatus = 'unpaid' | 'paid' | 'refunded';

export type OrderStatus =
  | 'PENDING_REVIEW'      // has Rx items, waiting for the pharmacist
  | 'REJECTED'            // Rx rejected; customer may re-upload
  | 'CONFIRMED'           // OTC-only orders start here; Rx orders after approval
  | 'PACKED'
  | 'OUT_FOR_DELIVERY'    // delivery only
  | 'READY_FOR_PICKUP'    // pickup only
  | 'COMPLETED'
  | 'CANCELLED';

export interface OrderLine {
  medicineId: string;
  nameSnapshot: string;      // brand + strength at time of order
  unitPricePesewas: number;  // snapshot
  qty: number;
  requiresPrescription: boolean;
}

export interface Prescription {
  imageDataUrl: string;      // compressed (see lib/image.ts)
  fileName: string;
  uploadedAt: string;
  doctorName?: string;
  notes?: string;
}

export interface StatusEvent { status: OrderStatus; at: string; by: Role | 'system'; note?: string; }

export interface Order {
  id: string;                // human-friendly, e.g. 'G1-240117-0042'
  userId: string;
  lines: OrderLine[];
  fulfilment: FulfilmentMethod;
  deliveryZoneId?: string;
  deliveryAddress?: string;
  pickupCode?: string;       // 6-char code shown for pickup orders
  subtotalPesewas: number;
  deliveryFeePesewas: number;
  totalPesewas: number;
  payment: { method: PaymentMethod; status: PaymentStatus; network?: MoMoNetwork; momoNumberMasked?: string; reference?: string; };
  prescription?: Prescription;
  rejectionReason?: string;
  status: OrderStatus;
  history: StatusEvent[];
  createdAt: string;
}

export type ServiceKind = 'consultation' | 'health-check';

export interface PharmacyService {
  id: string;                 // e.g. 'bp-check'
  kind: ServiceKind;
  name: string;
  description: string;
  durationMin: number;        // 15 | 20 | 30
  pricePesewas: number;       // 0 allowed (free)
  icon: string;
}

export type BookingStatus = 'BOOKED' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';

export interface Booking {
  id: string;
  userId: string;
  serviceId: string;
  start: string;              // ISO datetime
  end: string;
  mode: 'in-store' | 'phone'; // phone only for consultations
  notes?: string;
  status: BookingStatus;
  createdAt: string;
}

export interface DeliveryZone { id: string; name: string; feePesewas: number; etaText: string; }
```

---

## 5. Seed data requirements

### 5.1 Categories (exactly 8)
1. Pain & Fever
2. Cold, Cough & Flu
3. Malaria
4. Antibiotics & Anti-infectives *(Rx)*
5. Digestive Health
6. Vitamins & Supplements
7. Chronic Care: Blood Pressure & Diabetes *(Rx)*
8. First Aid & Personal Care

### 5.2 Medicines (~40)
- 4–6 per category, all common pharmacy items in Ghana (e.g. paracetamol, ibuprofen, cough syrups, ORS, antacids, multivitamins, vitamin C, artemether-lumefantrine, amoxicillin, metformin, amlodipine, antiseptic liquid, plasters, blood pressure monitor as a `device`).
- **About 25% Rx-only (~10 items):** every item in categories 4 and 7, plus malaria ACTs marked Rx for this demo.
- Prices are realistic GH₵ values stored as pesewas.
- Include **at least 4 low-stock items** (stock ≤ threshold), **2 out-of-stock items**, **3 items expiring within 90 days** of the current date, and **1 expired item** so the admin alerts have something to show. Compute dates relative to build time where practical, or set them in 2027 and document the assumption.
- At least 3 generic-alternative groups (e.g. two paracetamol brands, two amoxicillin brands) linked through `alternativeIds`.
- Each item gets 2–5 `symptomTags`.
- Images: no hot-linked web images. Use a generated placeholder (rounded tile in a category tint, with the form icon and the brand name).

### 5.3 Services (`services.json`)
| id | kind | name | duration | price |
|---|---|---|---|---|
| consult-general | consultation | Pharmacist Consultation | 20 min | Free |
| consult-medication-review | consultation | Medication Review | 30 min | GH₵ 30 |
| bp-check | health-check | Blood Pressure Check | 15 min | GH₵ 10 |
| sugar-check | health-check | Blood Sugar Test | 15 min | GH₵ 20 |
| malaria-rdt | health-check | Malaria Rapid Test (RDT) | 20 min | GH₵ 35 |
| bmi-check | health-check | BMI & Weight Check | 15 min | Free |

### 5.4 Delivery zones (`deliveryZones.json`)
| Zone | Fee | ETA |
|---|---|---|
| East Legon / Legon | GH₵ 15 | Same day |
| Madina / Adenta | GH₵ 20 | Same day |
| Accra Central / Osu | GH₵ 25 | Same day |
| Spintex / Tema | GH₵ 35 | Next day |
| Kasoa / Weija | GH₵ 40 | Next day |

**Free delivery** when the subtotal is ≥ GH₵ 300. Pickup is always free. Store address for pickup: "Group 1 Pharmacy (demo address), East Legon, Accra". Opening hours: Mon–Sat 8:00–20:00, Sun 12:00–18:00.

### 5.5 Demo users (`demoUsers.json`)
- Pharmacist: **Pharm. Akosua Mensah**, `pharmacist@group1.demo`
- Customers: **Kwame Asante** `kwame@group1.demo`, **Ama Owusu** `ama@group1.demo`
- Seed ~12 historical orders spread over the last 14 days, in mixed statuses, with 2 in `PENDING_REVIEW` (each with a sample prescription image from `src/assets/sample-rx-1.png` / `sample-rx-2.png`: generate simple fake handwritten-style placeholder images clearly marked "SAMPLE"), plus ~6 bookings.

---

## 6. Routes

### Public / customer
| Path | Page |
|---|---|
| `/` | Home |
| `/shop` | Catalogue (search, categories, filters, sort; query params sync, e.g. `/shop?q=fever&cat=pain-fever&rx=otc&sort=price-asc`) |
| `/medicine/:id` | Medicine detail (clinical card) |
| `/cart` | Cart |
| `/checkout` | Multi-step checkout *(login required)* |
| `/orders` | My orders *(customer)* |
| `/orders/:id` | Order detail + status timeline + re-upload Rx if rejected *(customer)* |
| `/services` | All services |
| `/services/book/:serviceId` | Booking flow *(login required)* |
| `/bookings` | My bookings *(customer)* |
| `/login` | Demo login (quick-login buttons) + "Register as new customer" |
| `/about` | About + disclaimer + opening hours + contact (demo) |
| `*` | 404 page |

### Admin (pharmacist only, `/admin/*`, guarded by `ProtectedRoute role="pharmacist"`)
| Path | Page |
|---|---|
| `/admin` | Overview: KPI cards + alerts + charts |
| `/admin/prescriptions` | Rx review queue |
| `/admin/orders` | Order management |
| `/admin/orders/:id` | Order detail + status actions |
| `/admin/inventory` | Inventory table + add/edit/hide |
| `/admin/bookings` | Bookings calendar |
| `/admin/settings` | "Reset demo data" button + storage usage |

Redirect rules: a customer visiting `/admin/*` sees a 403 page. A logged-out user on a protected route goes to `/login?next=<path>` and returns there after login.

---

## 7. Customer features (detailed)

### 7.1 Header (every page)
"G1" logo slot + **Group 1 Pharmacy** wordmark · global **search bar** (submits to `/shop?q=`) · links: Shop, Services, My Orders, My Bookings · cart icon with item-count badge · login / user menu (shows role, logout). On mobile: hamburger menu, with search below the logo row.
Above the header: a thin **DisclaimerBar** (dismissible for the session, always shown again on reload).

### 7.2 Catalogue `/shop`
- **Search** matches brand name, generic name, and symptom tags. Case-insensitive, accent-insensitive, ignores extra spaces; also partial-word matching ("para" → Paracetamol). Rank: exact brand > exact generic > startsWith > symptom tag > contains.
- **Category chips** (horizontal scroll on mobile).
- **Filters:** Rx / OTC / All · dosage form (multi) · price range (min–max) · in stock only (default ON).
- **Sort:** relevance (when searching), name A–Z, price low→high, price high→low.
- Result count, a "Clear filters" link, and an empty state with suggestions.
- **ProductCard:** placeholder image, brand + strength, generic name, price, **Rx badge (red) / OTC badge (green)**, stock indicator, "Add to cart" (disabled when out of stock, and for expired items).
- Hide `active: false` and expired medicines from customers.

### 7.3 Medicine detail `/medicine/:id` (full clinical card)
Brand + generic name, strength, form, pack size, manufacturer · Rx/OTC badge · price · stock status ("In stock", "Only 3 left", "Out of stock") · qty selector capped at `min(stock, maxQtyPerOrder ?? 10)` · Add to cart.
Tabs or sections: **Uses · Dosage guide · Side effects · Warnings**.
**Generic alternatives:** list of `alternativeIds` with price comparison ("Save GH₵ 4.00").
For Rx items, show a blue info box: *"Prescription required. You'll upload a photo of your prescription at checkout, and a pharmacist reviews it before your order is processed."*
Demo medical disclaimer at the bottom.

### 7.4 Cart `/cart`
- Line items with qty stepper (respects the stock and max-per-order limits), remove, line total.
- If any Rx item is present, show **RxNotice**: "Your cart contains prescription-only medicines. You'll need to upload a prescription."
- Summary: subtotal, "Delivery calculated at checkout", total.
- Re-validate on open: if stock dropped or an item became inactive or expired, adjust the qty and show a toast explaining what changed.
- Cart persists in `localStorage` per user (guest cart merges into the user cart on login).

### 7.5 Checkout `/checkout` (stepper)
1. **Fulfilment.** Delivery (select zone, address textarea, landmark/digital address optional, phone) **or** Pickup (shows the store address and hours). Shows the fee and ETA live; shows "Free delivery applied" when ≥ GH₵ 300.
2. **Prescription** *(only if the cart has Rx items)*. Upload JPG/PNG/PDF-as-image (accept `image/*`), preview, optional doctor name + notes. Compress client-side in `lib/image.ts` (max 1200 px longest side, JPEG quality 0.7, reject if still > 1.5 MB after compression). Required to continue.
3. **Payment** (big "DEMO — no real money is charged" label):
   - **Mobile Money:** choose network (MTN / Telecel / AirtelTigo), enter number. Validate in `lib/phone.ts`: 10 digits, starts with 0, known Ghana prefix. Warn (don't block) if the prefix doesn't match the chosen network. MTN: 024, 025, 053, 054, 055, 059 · Telecel: 020, 050 · AirtelTigo: 026, 027, 056, 057. Then open **MoMoModal**: "A payment prompt has been sent to 024•••••89. Approve on your phone…" with a 3-second spinner, then success. Include a small "Simulate failure" link for the demo that shows a retry state.
   - **Card (demo):** accepts only `4242 4242 4242 4242`, any future expiry, any 3-digit CVV. On submit, discard all card fields from state immediately.
   - **Cash on delivery / pickup:** order is placed as `unpaid`, and becomes `paid` when the pharmacist marks it `COMPLETED`.
   - **Rx orders paid by MoMo or card** are charged at placement in the demo. If the pharmacist rejects the order and the customer cancels, set `payment.status = 'refunded'` and show "Refund issued (demo)".
4. **Review & place order.** Line items, fulfilment, payment, totals, "I confirm the details are correct" checkbox → **Place order**.

On success: generate an order ID `G1-YYMMDD-####`, plus a 6-character `pickupCode` for pickup orders. Initial status is `PENDING_REVIEW` if any Rx line exists, otherwise `CONFIRMED`. **Reserve stock** (decrement) at placement. Clear the cart, then go to `/orders/:id` with a success banner.

### 7.6 Orders `/orders`, `/orders/:id`
- List with status badges and a filter (Active / Completed / Cancelled).
- Detail page: **OrderStatusTimeline** built from `history` (shows only the steps relevant to the fulfilment method), lines, totals, payment info (masked MoMo number), pickup code shown big for pickup orders.
- If `REJECTED`: show the pharmacist's reason in a red box + **"Upload new prescription"** (re-runs the upload component; on submit the status goes back to `PENDING_REVIEW` with a history event) + **"Cancel order"**.
- Customer can **cancel** while the status is `PENDING_REVIEW`, `REJECTED` or `CONFIRMED` (not after `PACKED`). Cancelling restores stock.
- "Reorder" button on completed orders: adds still-available items to the cart.

### 7.7 Services and bookings
- `/services`: two groups, **Consultations** and **Health Checks**, as cards with duration, price and a "Book" button.
- `/services/book/:serviceId`: pick a date (today → +14 days) → **SlotPicker** shows available slots → choose mode (in-store or phone, phone only for consultations) → notes → confirm.
- Slot rules (`lib/bookings.ts`): opening hours from 5.4, slots every 15 minutes, a slot is free only if `[start, start+duration)` doesn't overlap an existing non-cancelled booking (**single pharmacist, one booking at a time**), no past slots, last slot must end by closing time, the 13:00–14:00 lunch break is blocked.
- `/bookings`: upcoming and past; customer can cancel upcoming bookings up to 1 hour before the start.

---

## 8. Pharmacist admin dashboard

Layout: sidebar (Overview, Prescriptions [badge = pending count], Orders, Inventory, Bookings, Settings) + top bar showing "Pharm. Akosua Mensah · Pharmacist on duty". Collapses to a drawer on mobile.

### 8.1 Overview `/admin`
- **KPI cards:** Today's orders · Pending Rx reviews · Revenue this week (paid orders only) · Today's bookings · Low-stock items · Expiring ≤ 90 days.
- **Alerts panel:** out-of-stock, low-stock, expiring soon, expired (each links to a filtered inventory view).
- **Charts (Recharts):**
  1. Orders per day, last 14 days (bar)
  2. Revenue per day, last 14 days (line)
  3. Revenue by category (horizontal bar)
  4. Top 5 medicines by units sold (table or bar)
  Use the blue/gold palette, readable axis labels, tooltips with GH₵ formatting, and an empty state when there's no data.

### 8.2 Prescription review `/admin/prescriptions`
- Queue of `PENDING_REVIEW` orders, oldest first, with a waiting-time label ("waiting 2 h").
- Detail panel: prescription image with **zoom/fullscreen**, doctor name/notes, customer info, the Rx lines (highlighted) and OTC lines.
- Actions: **Approve** → `CONFIRMED` (history note "Prescription approved") · **Reject** → requires choosing a reason (dropdown: "Image unclear", "Prescription expired", "Medicine/strength doesn't match", "Missing prescriber details", "Other" + text) → `REJECTED`.

### 8.3 Orders `/admin/orders`
- Table: ID, customer, date, items count, total, fulfilment, payment status, status. Filters by status, fulfilment and date range; search by order ID or customer name.
- Detail page with only the **valid next actions** as buttons, driven by `lib/orderMachine.ts`.

#### Order state machine (`lib/orderMachine.ts`)
```
PENDING_REVIEW  → CONFIRMED (pharmacist approve) | REJECTED (pharmacist reject) | CANCELLED (customer)
REJECTED        → PENDING_REVIEW (customer re-upload) | CANCELLED (customer or pharmacist)
CONFIRMED       → PACKED (pharmacist) | CANCELLED (customer or pharmacist)
PACKED          → OUT_FOR_DELIVERY (pharmacist; delivery only) | READY_FOR_PICKUP (pharmacist; pickup only)
OUT_FOR_DELIVERY→ COMPLETED (pharmacist)
READY_FOR_PICKUP→ COMPLETED (pharmacist; must enter the matching pickup code)
COMPLETED, CANCELLED → (terminal)
```
Side effects:
- `CANCELLED` → restore stock. If paid by MoMo/card → `refunded`.
- `COMPLETED` with cash → `paid`.
- Every transition appends a `StatusEvent`.
- An invalid transition throws (and is unit-tested).

### 8.4 Inventory `/admin/inventory`
- Table with search, category filter and quick filters: Low stock · Out of stock · Expiring ≤ 90 days · Expired · Hidden. Rows highlighted (amber = low, red = out/expired).
- **Add / Edit** form for every `Medicine` field, validated: required names, price > 0, stock ≥ 0 integer, expiry date required, Rx toggle, symptom tags as chips, alternatives as a multi-select.
- **Hide/Show** (toggle `active`) instead of hard delete. Hard delete only if the item has never been ordered (with a confirm modal).
- Quick "+ Restock" action (adds a quantity).
- Expired items can't be sold (hidden from customers, blocked in the cart).

### 8.5 Bookings `/admin/bookings`
- **Week view** calendar (Mon–Sun columns, time rows), built with CSS grid (no calendar library needed). Booking blocks coloured by service kind; click to open the detail with actions **Confirm · Complete · No-show · Cancel**.
- Toggle to a list view for mobile.
- "Today" button and prev/next week navigation.

### 8.6 Settings `/admin/settings`
- **Reset demo data** (confirm modal): clears all `group1:*` keys and reloads the seed data.
- Shows approximate `localStorage` usage, plus a warning if it's close to the ~5 MB limit (prescription images are the main cost).

---

## 9. Home page `/` (exact order)

1. **Header** (7.1)
2. **Services strip.** Section title "Our Pharmacy Services", subtitle "Book a pharmacist consultation or a quick health check". Cards for all 6 services (icon, name, duration, price or "Free", **Book** button → `/services/book/:id`), plus a "View all services" link. Horizontally scrollable on mobile, 3-column grid on desktop.
3. **Group 1 Members table** (must be the last content section, just above the footer).
4. **Footer:** © 2026 Group 1 · Academic demo project · opening hours · links (Shop, Services, About) · disclaimer text.

### Group 1 Members table
Put this in `src/data/members.ts` and render it in `components/home/MembersTable.tsx`. **Keep exactly this order and spelling:**

```ts
export const members = [
  { name: 'Adjei Derrick Opare',          studentId: '10341080' },
  { name: 'Ofori Benjamin',               studentId: '10346668' },
  { name: 'Wisdom Addai',                 studentId: '10350559' },
  { name: 'Nii Okaikoi Benedict Agotey',  studentId: '10346657' },
  { name: 'Audrey NanaYaa Nhyira Obeng',  studentId: '10350665' },
  { name: 'Grace Naa Akua Malm',          studentId: '10343127' },
  { name: 'Padmore Agyare Dankyi',        studentId: '10343654' },
  { name: 'Asamoah Adelaide',             studentId: '10341325' },
  { name: 'Joseph Afotey Agbeshie',       studentId: '10346684' },
] as const;
```

Table design: heading **"Group 1 Members"**, columns **No. · Full Name · Student ID**, numbered 1–9, UPSA-blue header row with white text, a thin gold rule under the heading, zebra rows, student IDs in a monospace font, and a semantic `<table>` with `<caption>` and `<th scope="col">`. On small screens keep it a table with horizontal scroll (don't turn it into cards).

---

## 10. Design system (UPSA-themed)

UPSA's official colours are **blue and gold**. Exact official hex values weren't available, so define them as tokens that are easy to change in one place:

```css
/* src/styles/index.css */
:root {
  --upsa-blue-900: #0A1F4D;   /* headers, sidebar */
  --upsa-blue-700: #123A8C;   /* primary buttons, links */
  --upsa-blue-100: #E7EEFB;   /* tints, selected states */
  --upsa-gold-500: #E8B10E;   /* accents, highlights, rules */
  --upsa-gold-100: #FDF4D6;   /* soft gold backgrounds */
  --rx-red: #C62828;          /* Rx badge, errors */
  --otc-green: #2E7D32;       /* OTC badge, success */
  --warn-amber: #B26A00;      /* low stock */
  --ink: #1A1F2B;
  --muted: #5B6475;
  --surface: #FFFFFF;
  --bg: #F6F8FC;
}
```

Expose these to Tailwind as `upsa-blue-*`, `upsa-gold-*`, etc.

- **Contrast rule:** gold is an accent only. Never use gold text on white; use dark ink on gold or gold on blue-900. All text must meet WCAG AA.
- Typography: `Inter` (or a system UI stack) for UI; headings semibold; base 16 px.
- Rounded-xl cards, subtle shadows, generous spacing, clean clinical look.
- Primary button: blue-700 background, white text; secondary: white with a blue border; accent CTA: gold background with blue-900 text.
- Mobile-first; breakpoints `sm 640 / md 768 / lg 1024 / xl 1280`. Test at 360 px width.
- Accessibility: visible focus rings (gold), labelled inputs, `aria-live` toasts, keyboard-operable modals with focus trap and Esc to close, alt text on images.

---

## 11. State and persistence

- One Zustand store per domain (section 3), each wrapped in `persist` with keys `group1:auth`, `group1:catalogue`, `group1:cart:<userId|guest>`, `group1:orders`, `group1:bookings`.
- `lib/storage.ts` holds `SCHEMA_VERSION = 1`. On load, if the stored version differs, re-seed from JSON (and tell the user with a toast).
- First load (no keys present): seed from `src/data/*.json`.
- Wrap every `localStorage` read/write in try/catch. If a write fails with a quota error (e.g. a large prescription image), show a clear toast and don't crash.
- Cross-tab sync is nice-to-have: listen to the `storage` event to refresh stores.

---

## 12. Tests (Vitest) — required

Write unit tests for these pure functions:

| File | Must cover |
|---|---|
| `money.test.ts` | pesewas ↔ GH₵ formatting, rounding, `GH₵ 1,250.00` grouping |
| `search.test.ts` | brand/generic/symptom match, partial match, ranking order, filters combine correctly, inactive/expired hidden |
| `cart.test.ts` | totals, qty capped by stock and `maxQtyPerOrder`, Rx detection, revalidation when stock drops |
| `delivery.test.ts` | zone fees, free delivery at ≥ GH₵ 300 (boundary at exactly 300), pickup = 0 |
| `orderMachine.test.ts` | every valid transition; invalid transitions throw; pickup vs delivery branch; side effects (stock restore, refund, cash → paid); pickup code required to complete |
| `stock.test.ts` | reserve/restore, low-stock threshold, expiring ≤ 90 days, expired |
| `bookings.test.ts` | slot generation within hours, lunch break blocked, overlap detection, past slots excluded, last slot fits before closing |
| `phone.test.ts` | valid/invalid numbers, network prefix match/mismatch |

Plus one React Testing Library smoke test: the home page renders the **Services strip** and the **Group 1 Members table with all 9 names in order**.

`npm run test`, `npm run lint` and `npm run typecheck` must all pass with zero errors.

---

## 13. Build order (milestones)

Work in this order and run the app after each milestone:

1. **Scaffold:** Vite + TS + Tailwind + Router + ESLint/Prettier + Vitest; design tokens; layout (Header, Footer, DisclaimerBar); 404.
2. **Types + seed data** (all JSON files, ~40 medicines meeting the 5.2 rules) + `lib/storage.ts` + stores.
3. **Home page** (Services strip + Members table) + smoke test.
4. **Catalogue + search/filter/sort** + medicine detail page + `search` tests.
5. **Auth** (demo quick-login, register customer, ProtectedRoute, role redirects).
6. **Cart** + `cart`/`money` tests.
7. **Checkout** (fulfilment, Rx upload + compression, mock payments, place order) + `delivery`/`phone`/`stock` tests.
8. **Customer orders** (timeline, cancel, re-upload, reorder) + `orderMachine` + tests.
9. **Services & bookings** (slot picker, my bookings) + `bookings` tests.
10. **Admin:** overview KPIs + alerts → Rx queue → orders → inventory → bookings calendar → charts → settings/reset.
11. **Polish:** responsive pass at 360/768/1280 px, accessibility pass, empty/loading/error states everywhere, toasts.
12. **Deploy prep:** `vercel.json`, README (setup, demo accounts, how to reset data, team members), `npm run build` passes.

---

## 14. Definition of done (acceptance checklist)

- [ ] Home page shows the header, Services strip, then the **Group 1 Members** table (9 rows, exact names/IDs/order), then the footer.
- [ ] Customer can search "fever", filter to OTC, add to cart, check out with **pickup + MoMo**, and see the order as `CONFIRMED` with a pickup code.
- [ ] Customer can order an **Rx item with delivery**: checkout forces a prescription upload, and the order shows `PENDING_REVIEW`.
- [ ] Pharmacist **rejects** it with a reason → customer sees the reason, re-uploads → pharmacist **approves** → order moves through PACKED → OUT_FOR_DELIVERY → COMPLETED.
- [ ] Cancelling restores stock; a cancelled MoMo/card order shows "Refunded (demo)".
- [ ] Customer books a **Blood Pressure Check**; that slot is no longer available to anyone else; pharmacist sees it on the week calendar and can mark it Completed.
- [ ] Admin overview shows KPIs, alerts (low stock, expiring, expired) and 4 charts with seed data.
- [ ] Inventory add/edit/hide works and is reflected immediately in the shop.
- [ ] Expired and hidden medicines never appear to customers.
- [ ] Card form accepts only the test number, and no card data appears anywhere in `localStorage` (check DevTools → Application).
- [ ] Disclaimer visible; UPSA blue/gold theme applied; no official UPSA logo used.
- [ ] Works at 360 px width; keyboard navigation works for cart, checkout and modals.
- [ ] "Reset demo data" restores the original seed.
- [ ] `npm run test`, `npm run lint`, `npm run typecheck`, `npm run build` all pass.
- [ ] Deployed to Vercel, and deep links (e.g. `/admin/orders`) load directly.

---

## 15. Out of scope (do not build)

Real backend or database · real payments or Paystack · real authentication/passwords · email/SMS notifications · delivery rider role · multiple branches · refill reminders · chat with a pharmacist · drug-interaction checker · multi-language support · PWA/offline install.
