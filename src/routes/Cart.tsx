import { ShoppingCart, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { RxNotice } from '../components/cart/RxNotice';
import { useCartRevalidation } from '../components/cart/useCartRevalidation';
import { MedicineImage } from '../components/catalogue/MedicineImage';
import { RxBadge } from '../components/ui/Badge';
import { ButtonLink } from '../components/ui/Button';
import { Card, EmptyState, PageHeader, QtyStepper } from '../components/ui/misc';
import { cartHasRx, cartSubtotal, maxQtyFor, resolveCart } from '../lib/cart';
import { amountToFreeDelivery, FREE_DELIVERY_THRESHOLD_PESEWAS } from '../lib/delivery';
import { formatGHS } from '../lib/money';
import { useCatalogueStore } from '../store/catalogueStore';
import { useCartStore } from '../store/cartStore';

export default function Cart() {
  useCartRevalidation();
  const items = useCartStore((s) => s.items);
  const setQty = useCartStore((s) => s.setQty);
  const remove = useCartStore((s) => s.remove);
  const medicines = useCatalogueStore((s) => s.medicines);
  const lines = resolveCart(items, medicines);
  const subtotal = cartSubtotal(items, medicines);
  const hasRx = cartHasRx(items, medicines);
  const toFree = amountToFreeDelivery(subtotal);

  if (lines.length === 0) {
    return (
      <>
        <PageHeader title="Your cart" />
        <EmptyState icon={<ShoppingCart className="h-6 w-6" />} title="Your cart is empty" action={<ButtonLink to="/shop">Browse medicines</ButtonLink>}>
          Search for a medicine or symptom to get started.
        </EmptyState>
      </>
    );
  }

  return (
    <div>
      <PageHeader title="Your cart" />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
          {hasRx && <RxNotice />}
          <ul className="space-y-3">
            {lines.map(({ medicine: m, qty, lineTotalPesewas }) => (
              <li key={m.id}>
                <Card className="flex flex-wrap items-center gap-4 p-3 sm:flex-nowrap">
                  <MedicineImage med={m} size="sm" className="h-16 w-16 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link to={`/medicine/${m.id}`} className="font-semibold hover:underline">
                        {m.brandName} {m.strength}
                      </Link>
                      <RxBadge rx={m.requiresPrescription} />
                    </div>
                    <p className="text-sm text-muted">{m.genericName} · {m.packSize}</p>
                    <p className="text-sm text-muted">{formatGHS(m.pricePesewas)} each · max {maxQtyFor(m)}</p>
                  </div>
                  <div className="flex w-full items-center justify-between gap-4 sm:w-auto">
                    <QtyStepper value={qty} max={maxQtyFor(m)} onChange={(n) => setQty(m, n)} label={`quantity of ${m.brandName}`} />
                    <p className="w-24 text-right font-bold tabular-nums">{formatGHS(lineTotalPesewas)}</p>
                    <button type="button" onClick={() => remove(m.id)} className="rounded-lg p-2 text-rx-red hover:bg-red-50" aria-label={`Remove ${m.brandName} from cart`}>
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </div>

        <aside>
          <Card className="space-y-3 p-5 lg:sticky lg:top-24">
            <h2 className="text-lg text-upsa-blue-900">Summary</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-semibold tabular-nums">{formatGHS(subtotal)}</dd></div>
              <div className="flex justify-between text-muted"><dt>Delivery</dt><dd>Calculated at checkout</dd></div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base">
                <dt className="font-semibold">Total</dt>
                <dd className="font-bold tabular-nums text-upsa-blue-900">{formatGHS(subtotal)}</dd>
              </div>
            </dl>
            <p className="rounded-lg bg-upsa-gold-100 px-3 py-2 text-xs text-upsa-blue-900">
              {toFree > 0 ? (
                <>Add {formatGHS(toFree)} more for free delivery (orders from {formatGHS(FREE_DELIVERY_THRESHOLD_PESEWAS)}).</>
              ) : (
                <>Your order qualifies for free delivery.</>
              )}
            </p>
            <ButtonLink to="/checkout" size="lg" className="w-full">Go to checkout</ButtonLink>
            <Link to="/shop" className="block text-center text-sm font-medium text-upsa-blue-700 hover:underline">Continue shopping</Link>
          </Card>
        </aside>
      </div>
    </div>
  );
}
