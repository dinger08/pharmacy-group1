import { ShoppingCart } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Medicine } from '../../types';
import { maxQtyFor } from '../../lib/cart';
import { formatGHS } from '../../lib/money';
import { isExpired } from '../../lib/stock';
import { useCartStore } from '../../store/cartStore';
import { toast } from '../../store/uiStore';
import { RxBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { StockIndicator } from '../product/StockIndicator';
import { MedicineImage } from './MedicineImage';

export function ProductCard({ med }: { med: Medicine }) {
  const add = useCartStore((s) => s.add);
  const inCart = useCartStore((s) => s.items.find((i) => i.medicineId === med.id)?.qty ?? 0);
  const unavailable = med.stock <= 0 || isExpired(med) || !med.active;
  const atLimit = inCart >= maxQtyFor(med);

  function onAdd() {
    add(med, 1);
    toast(`${med.brandName} ${med.strength} added to cart`, 'success', 2500);
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 transition-shadow hover:shadow-md">
      <Link to={`/medicine/${med.id}`} className="relative block p-3 pb-0" tabIndex={-1} aria-hidden>
        <MedicineImage med={med} className="aspect-[2/1] w-full min-[420px]:aspect-[4/3]" />
        <RxBadge rx={med.requiresPrescription} className="absolute left-5 top-5" />
      </Link>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="font-semibold leading-snug text-ink">
          <Link to={`/medicine/${med.id}`} className="hover:text-upsa-blue-700 hover:underline">
            {med.brandName} <span className="font-normal text-muted">{med.strength}</span>
          </Link>
        </h3>
        <p className="text-sm text-muted">{med.genericName}</p>
        <p className="text-xs text-muted">{med.packSize}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div>
            <p className="text-lg font-bold text-upsa-blue-900">{formatGHS(med.pricePesewas)}</p>
            <StockIndicator med={med} />
          </div>
        </div>
        <Button className="mt-2 w-full" size="sm" onClick={onAdd} disabled={unavailable || atLimit} aria-label={`Add ${med.brandName} ${med.strength} to cart`}>
          <ShoppingCart className="h-4 w-4" aria-hidden />
          {unavailable ? 'Unavailable' : atLimit ? 'Limit reached' : 'Add to cart'}
        </Button>
      </div>
    </article>
  );
}
