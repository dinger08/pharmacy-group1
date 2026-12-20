import { AlertTriangle, ArrowLeft, Info, ShoppingCart } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MedicineImage } from '../components/catalogue/MedicineImage';
import { StockIndicator } from '../components/product/StockIndicator';
import { RxBadge } from '../components/ui/Badge';
import { Button, ButtonLink } from '../components/ui/Button';
import { FORM_LABEL } from '../components/ui/Icon';
import { Card, EmptyState, InfoBox, QtyStepper } from '../components/ui/misc';
import { maxQtyFor } from '../lib/cart';
import { formatGHS } from '../lib/money';
import { isCustomerVisible } from '../lib/search';
import { useCatalogueStore } from '../store/catalogueStore';
import { useCartStore } from '../store/cartStore';
import { toast } from '../store/uiStore';

export const DEMO_MED_DISCLAIMER = "Information is for demonstration only. Always follow your pharmacist's or doctor's advice.";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card as="section" className="p-5">
      <h2 className="mb-2 text-lg text-upsa-blue-900">{title}</h2>
      {children}
    </Card>
  );
}

function List({ items, empty }: { items: string[]; empty: string }) {
  if (items.length === 0) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm text-ink">
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  );
}

export default function MedicineDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const medicines = useCatalogueStore((s) => s.medicines);
  const categories = useCatalogueStore((s) => s.categories);
  const med = medicines.find((m) => m.id === id);
  const add = useCartStore((s) => s.add);
  const inCart = useCartStore((s) => s.items.find((i) => i.medicineId === id)?.qty ?? 0);
  const [qty, setQty] = useState(1);

  if (!med || !isCustomerVisible(med)) {
    return (
      <EmptyState title="Medicine not available" action={<ButtonLink to="/shop">Browse the shop</ButtonLink>}>
        This medicine doesn't exist or isn't currently available.
      </EmptyState>
    );
  }

  const m = med;
  const max = Math.max(0, maxQtyFor(m) - inCart);
  const unavailable = m.stock <= 0;
  const category = categories.find((c) => c.id === m.categoryId);
  const alternatives = m.alternativeIds
    .map((a) => medicines.find((x) => x.id === a))
    .filter((x): x is NonNullable<typeof x> => !!x && isCustomerVisible(x));

  function onAdd() {
    const n = Math.min(qty, max);
    add(m, n);
    toast(`${m.brandName} ${m.strength} ×${n} added to cart`, 'success', 3000);
    setQty(1);
  }

  return (
    <div>
      <button type="button" onClick={() => navigate(-1)} className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-upsa-blue-700 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back
      </button>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <MedicineImage med={m} size="lg" className="aspect-[2/1] w-full max-w-md sm:aspect-square" />

        <div>
          {category && (
            <Link to={`/shop?cat=${category.id}`} className="text-sm font-medium text-upsa-blue-700 hover:underline">
              {category.name}
            </Link>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold text-upsa-blue-900 sm:text-3xl">
              {m.brandName} <span className="font-normal text-muted">{m.strength}</span>
            </h1>
            <RxBadge rx={m.requiresPrescription} />
          </div>
          <p className="mt-1 text-lg text-muted">{m.genericName}</p>

          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
            <div><dt className="text-muted">Strength</dt><dd className="font-medium">{m.strength}</dd></div>
            <div><dt className="text-muted">Form</dt><dd className="font-medium">{FORM_LABEL[m.form]}</dd></div>
            <div><dt className="text-muted">Pack size</dt><dd className="font-medium">{m.packSize}</dd></div>
            <div><dt className="text-muted">Manufacturer</dt><dd className="font-medium">{m.manufacturer}</dd></div>
          </dl>

          <div className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-2">
            <p className="text-3xl font-bold text-upsa-blue-900">{formatGHS(m.pricePesewas)}</p>
            <StockIndicator med={m} className="text-sm" />
          </div>

          {m.requiresPrescription && (
            <InfoBox tone="blue" icon={<Info className="h-5 w-5" />} className="mt-4">
              <strong>Prescription required.</strong> You'll upload a photo of your prescription at checkout, and a pharmacist reviews it before your order is
              processed.
            </InfoBox>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {!unavailable && max > 0 && <QtyStepper value={Math.min(qty, max)} max={max} onChange={setQty} label="quantity" />}
            <Button size="lg" onClick={onAdd} disabled={unavailable || max <= 0}>
              <ShoppingCart className="h-5 w-5" aria-hidden />
              {unavailable ? 'Out of stock' : max <= 0 ? 'Limit reached' : 'Add to cart'}
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted">
            Max {maxQtyFor(m)} per order{inCart > 0 && ` · ${inCart} already in your cart`}.
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Section title="Uses"><List items={m.uses} empty="No information." /></Section>
        <Section title="Dosage guide"><p className="text-sm text-ink">{m.dosageGuide}</p></Section>
        <Section title="Side effects"><List items={m.sideEffects} empty="No common side effects listed." /></Section>
        <Section title="Warnings"><List items={m.warnings} empty="No specific warnings listed." /></Section>
      </div>

      {alternatives.length > 0 && (
        <section className="mt-8" aria-labelledby="alts">
          <h2 id="alts" className="mb-3 text-xl text-upsa-blue-900">Generic alternatives</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {alternatives.map((a) => {
              const diff = m.pricePesewas - a.pricePesewas;
              return (
                <li key={a.id}>
                  <Link to={`/medicine/${a.id}`} className="flex items-center gap-4 rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200 hover:ring-upsa-blue-700">
                    <MedicineImage med={a} size="sm" className="h-14 w-14 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">
                        {a.brandName} <span className="font-normal text-muted">{a.strength}</span>
                      </p>
                      <p className="text-sm text-muted">{a.packSize} · {a.manufacturer}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-upsa-blue-900">{formatGHS(a.pricePesewas)}</p>
                      {diff > 0 && <p className="text-xs font-semibold text-otc-green">Save {formatGHS(diff)}</p>}
                      {diff < 0 && <p className="text-xs text-muted">{formatGHS(-diff)} more</p>}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <InfoBox tone="gold" icon={<AlertTriangle className="h-5 w-5 text-warn-amber" />} className="mt-8">
        {DEMO_MED_DISCLAIMER}
      </InfoBox>
    </div>
  );
}
