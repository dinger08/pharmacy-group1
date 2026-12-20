import clsx from 'clsx';
import { Check, ShoppingCart } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Prescription } from '../types';
import { useCartRevalidation } from '../components/cart/useCartRevalidation';
import { FulfilmentStep, type FulfilmentErrors, type FulfilmentState } from '../components/checkout/FulfilmentStep';
import { PaymentStep, type PaymentState } from '../components/checkout/PaymentStep';
import { RxUploadStep } from '../components/checkout/RxUploadStep';
import { RxBadge } from '../components/ui/Badge';
import { Button, ButtonLink } from '../components/ui/Button';
import { Card, EmptyState, InfoBox, PageHeader } from '../components/ui/misc';
import { deliveryZones } from '../data/seed';
import { cartHasRx, cartSubtotal, resolveCart } from '../lib/cart';
import { deliveryFee, STORE_ADDRESS } from '../lib/delivery';
import { formatGHS } from '../lib/money';
import { maskPhone, validateGhanaPhone } from '../lib/phone';
import { useCurrentUser } from '../store/authStore';
import { useCartStore } from '../store/cartStore';
import { useCatalogueStore } from '../store/catalogueStore';
import { useOrderStore } from '../store/orderStore';
import { toast } from '../store/uiStore';

type StepId = 'fulfilment' | 'prescription' | 'payment' | 'review';
const STEP_LABEL: Record<StepId, string> = { fulfilment: 'Fulfilment', prescription: 'Prescription', payment: 'Payment', review: 'Review' };
const PAY_LABEL = { momo: 'Mobile Money', card: 'Card (demo)', cash: 'Cash' } as const;

export default function Checkout() {
  useCartRevalidation();
  const user = useCurrentUser()!;
  const navigate = useNavigate();
  const items = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clear);
  const medicines = useCatalogueStore((s) => s.medicines);
  const placeOrder = useOrderStore((s) => s.placeOrder);

  const lines = resolveCart(items, medicines);
  const subtotal = cartSubtotal(items, medicines);
  const hasRx = cartHasRx(items, medicines);
  const steps = useMemo<StepId[]>(() => (hasRx ? ['fulfilment', 'prescription', 'payment', 'review'] : ['fulfilment', 'payment', 'review']), [hasRx]);

  const [stepIdx, setStepIdx] = useState(0);
  const [fulfil, setFulfil] = useState<FulfilmentState>({ method: 'delivery', zoneId: '', address: '', landmark: '', phone: user.phone });
  const [fErrors, setFErrors] = useState<FulfilmentErrors>({});
  const [rx, setRx] = useState<Prescription | undefined>();
  const [rxError, setRxError] = useState<string | null>(null);
  const [payment, setPayment] = useState<PaymentState>({ method: 'momo', network: 'MTN', momoNumber: user.phone, authorised: false });
  const [payError, setPayError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState<string | null>(null);

  const step = steps[Math.min(stepIdx, steps.length - 1)];
  const zone = deliveryZones.find((z) => z.id === fulfil.zoneId);
  const fee = fulfil.method === 'pickup' || !zone ? 0 : deliveryFee('delivery', zone, subtotal);
  const total = subtotal + fee;

  if (lines.length === 0 && !placing) {
    return (
      <>
        <PageHeader title="Checkout" />
        <EmptyState icon={<ShoppingCart className="h-6 w-6" />} title="Your cart is empty" action={<ButtonLink to="/shop">Browse medicines</ButtonLink>}>
          Add something to your cart before checking out.
        </EmptyState>
      </>
    );
  }

  function goTo(i: number) {
    setStepIdx(i);
    window.scrollTo({ top: 0 });
  }

  function validateStep(s: StepId): boolean {
    if (s === 'fulfilment') {
      const e: FulfilmentErrors = {};
      if (fulfil.method === 'delivery') {
        if (!fulfil.zoneId) e.zoneId = 'Choose a delivery zone.';
        if (fulfil.address.trim().length < 5) e.address = 'Enter your delivery address.';
        const p = validateGhanaPhone(fulfil.phone);
        if (!p.valid) e.phone = p.error;
      }
      setFErrors(e);
      return Object.keys(e).length === 0;
    }
    if (s === 'prescription') {
      if (!rx) {
        setRxError('Please upload a photo of your prescription to continue.');
        return false;
      }
      setRxError(null);
      return true;
    }
    if (s === 'payment') {
      if (payment.method !== 'cash' && !payment.authorised) {
        setPayError(payment.method === 'momo' ? 'Approve the Mobile Money prompt first.' : 'Enter the demo card details first.');
        return false;
      }
      setPayError(null);
      return true;
    }
    return true;
  }

  function next() {
    if (validateStep(step)) goTo(stepIdx + 1);
  }

  function place() {
    if (!confirmed) return;
    for (const s of steps.slice(0, -1)) {
      if (!validateStep(s)) {
        goTo(steps.indexOf(s));
        return;
      }
    }
    setPlacing(true);
    setPlaceError(null);
    try {
      const address = [fulfil.address.trim(), fulfil.landmark.trim()].filter(Boolean).join(' · Landmark: ');
      const order = placeOrder({
        userId: user.id,
        items,
        fulfilment: fulfil.method,
        deliveryZoneId: fulfil.method === 'delivery' ? fulfil.zoneId : undefined,
        deliveryAddress: fulfil.method === 'delivery' ? address : undefined,
        contactPhone: fulfil.method === 'delivery' ? validateGhanaPhone(fulfil.phone).normalized : user.phone,
        payment: { method: payment.method, network: payment.network, momoNumber: payment.method === 'momo' ? payment.momoNumber : undefined },
        prescription: hasRx ? rx : undefined,
      });
      clearCart();
      navigate(`/orders/${order.id}?placed=1`, { replace: true });
    } catch (err) {
      setPlacing(false);
      const msg = (err as Error).message;
      setPlaceError(msg);
      toast(msg, 'error', 8000);
    }
  }

  return (
    <div>
      <PageHeader title="Checkout" />

      <ol className="mb-6 flex flex-wrap items-center gap-2 text-sm" aria-label="Checkout progress">
        {steps.map((s, i) => {
          const done = i < stepIdx;
          const current = i === stepIdx;
          return (
            <li key={s} className="flex items-center gap-2">
              <button
                type="button"
                disabled={i > stepIdx}
                onClick={() => goTo(i)}
                aria-current={current ? 'step' : undefined}
                className={clsx(
                  'flex items-center gap-2 rounded-full px-3 py-1.5 font-medium',
                  current && 'bg-upsa-blue-900 text-white',
                  done && 'bg-upsa-blue-100 text-upsa-blue-900 hover:bg-upsa-blue-700 hover:text-white',
                  !current && !done && 'bg-white text-muted ring-1 ring-slate-200',
                )}
              >
                <span className={clsx('flex h-5 w-5 items-center justify-center rounded-full text-xs', current ? 'bg-upsa-gold-500 text-upsa-blue-900' : done ? 'bg-upsa-blue-700 text-white' : 'bg-slate-200')}>
                  {done ? <Check className="h-3 w-3" aria-hidden /> : i + 1}
                </span>
                {STEP_LABEL[s]}
              </button>
              {i < steps.length - 1 && <span className="text-slate-300" aria-hidden>›</span>}
            </li>
          );
        })}
      </ol>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <Card as="section" className="p-5">
          <h2 className="mb-4 text-xl text-upsa-blue-900">
            {stepIdx + 1}. {STEP_LABEL[step]}
          </h2>

          {step === 'fulfilment' && <FulfilmentStep value={fulfil} onChange={setFulfil} subtotalPesewas={subtotal} errors={fErrors} />}

          {step === 'prescription' && (
            <div className="space-y-4">
              <InfoBox>
                Your order includes prescription-only medicines. A pharmacist will check your prescription before your order is processed. You can cancel any time before
                it's packed.
              </InfoBox>
              <RxUploadStep value={rx} onChange={(p) => { setRx(p); if (p) setRxError(null); }} />
              {rxError && <p className="text-sm font-medium text-rx-red" role="alert">{rxError}</p>}
            </div>
          )}

          {step === 'payment' && (
            <>
              <PaymentStep value={payment} onChange={(p) => { setPayment(p); if (p.authorised || p.method === 'cash') setPayError(null); }} fulfilment={fulfil.method} totalPesewas={total} onDone={() => goTo(stepIdx + 1)} />
              {payError && <p className="mt-3 text-sm font-medium text-rx-red" role="alert">{payError}</p>}
            </>
          )}

          {step === 'review' && (
            <div className="space-y-5">
              <div>
                <h3 className="mb-2 font-semibold">Items</h3>
                <ul className="divide-y divide-slate-200 rounded-xl ring-1 ring-slate-200">
                  {lines.map((l) => (
                    <li key={l.medicine.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                      <span className="flex-1">
                        {l.medicine.brandName} {l.medicine.strength} <span className="text-muted">× {l.qty}</span>
                      </span>
                      {l.medicine.requiresPrescription && <RxBadge rx />}
                      <span className="w-24 text-right font-semibold tabular-nums">{formatGHS(l.lineTotalPesewas)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div className="rounded-xl bg-bg p-3">
                  <dt className="font-semibold">{fulfil.method === 'delivery' ? 'Delivery' : 'Pickup'}</dt>
                  <dd className="mt-1 text-muted">
                    {fulfil.method === 'delivery' ? (
                      <>
                        {zone?.name} · {zone?.etaText}
                        <br />
                        {fulfil.address}
                        {fulfil.landmark && <><br />Landmark: {fulfil.landmark}</>}
                        <br />
                        Phone: {fulfil.phone}
                      </>
                    ) : (
                      STORE_ADDRESS
                    )}
                  </dd>
                </div>
                <div className="rounded-xl bg-bg p-3">
                  <dt className="font-semibold">Payment</dt>
                  <dd className="mt-1 text-muted">
                    {PAY_LABEL[payment.method]}
                    {payment.method === 'momo' && <> · {payment.network} {maskPhone(payment.momoNumber)}</>}
                    {payment.method === 'cash' ? ' (pay on receipt)' : ' (approved, demo)'}
                  </dd>
                </div>
                {hasRx && rx && (
                  <div className="rounded-xl bg-bg p-3 sm:col-span-2">
                    <dt className="font-semibold">Prescription</dt>
                    <dd className="mt-1 flex items-center gap-3 text-muted">
                      <img src={rx.imageDataUrl} alt="Prescription thumbnail" className="h-14 w-11 rounded object-cover" />
                      {rx.fileName}
                      {rx.doctorName && <> · {rx.doctorName}</>}
                    </dd>
                  </div>
                )}
              </dl>
              {hasRx && <InfoBox tone="gold">Your order will be <strong>pending review</strong> until a pharmacist approves your prescription.</InfoBox>}
              <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-upsa-blue-100/60 p-3 text-sm font-medium">
                <input type="checkbox" className="mt-0.5 h-5 w-5 accent-upsa-blue-700" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
                I confirm the details are correct
              </label>
              {placeError && <p className="text-sm font-medium text-rx-red" role="alert">{placeError}</p>}
            </div>
          )}

          <div className="mt-6 flex flex-wrap justify-between gap-3 border-t border-slate-200 pt-4">
            {stepIdx > 0 ? (
              <Button variant="secondary" onClick={() => goTo(stepIdx - 1)}>Back</Button>
            ) : (
              <ButtonLink to="/cart" variant="secondary">Back to cart</ButtonLink>
            )}
            {step === 'review' ? (
              <Button variant="accent" size="lg" onClick={place} disabled={!confirmed || placing}>
                {placing ? 'Placing order…' : `Place order · ${formatGHS(total)}`}
              </Button>
            ) : (
              <Button onClick={next}>Continue</Button>
            )}
          </div>
        </Card>

        <aside>
          <Card className="space-y-3 p-5 lg:sticky lg:top-24">
            <h2 className="text-lg text-upsa-blue-900">Order summary</h2>
            <p className="text-sm text-muted">
              {lines.reduce((s, l) => s + l.qty, 0)} items{hasRx && ' · includes Rx'}
            </p>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums">{formatGHS(subtotal)}</dd></div>
              <div className="flex justify-between">
                <dt>{fulfil.method === 'pickup' ? 'Pickup' : 'Delivery'}</dt>
                <dd className="tabular-nums">{fulfil.method === 'pickup' ? 'Free' : !zone ? 'Choose zone' : fee === 0 ? 'Free' : formatGHS(fee)}</dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base">
                <dt className="font-semibold">Total</dt>
                <dd className="font-bold tabular-nums text-upsa-blue-900">{formatGHS(total)}</dd>
              </div>
            </dl>
          </Card>
        </aside>
      </div>
    </div>
  );
}
