import clsx from 'clsx';
import type { DosageForm } from '../../types';
import type { RxFilter, SortKey } from '../../lib/search';
import { FORM_LABEL } from '../ui/Icon';
import { fieldClass } from '../ui/Input';

export interface FilterValues {
  rx: RxFilter;
  forms: DosageForm[];
  min: string;
  max: string;
  inStockOnly: boolean;
}

export function FilterPanel({ values, onChange, availableForms }: { values: FilterValues; onChange: (v: Partial<FilterValues>) => void; availableForms: DosageForm[] }) {
  const seg = (active: boolean) =>
    clsx('flex-1 px-3 py-1.5 text-sm font-medium first:rounded-l-lg last:rounded-r-lg', active ? 'bg-upsa-blue-700 text-white' : 'bg-white text-ink hover:bg-upsa-blue-100');

  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-upsa-blue-900">Type</legend>
        <div className="flex overflow-hidden rounded-lg border border-slate-300">
          {(['all', 'otc', 'rx'] as RxFilter[]).map((r) => (
            <button key={r} type="button" className={seg(values.rx === r)} aria-pressed={values.rx === r} onClick={() => onChange({ rx: r })}>
              {r === 'all' ? 'All' : r === 'otc' ? 'OTC' : 'Rx'}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-upsa-blue-900">Dosage form</legend>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
          {availableForms.map((f) => (
            <label key={f} className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4 accent-upsa-blue-700"
                checked={values.forms.includes(f)}
                onChange={(e) => onChange({ forms: e.target.checked ? [...values.forms, f] : values.forms.filter((x) => x !== f) })}
              />
              {FORM_LABEL[f]}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-upsa-blue-900">Price (GH₵)</legend>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="price-min">Minimum price in cedis</label>
          <input id="price-min" type="number" inputMode="decimal" min={0} placeholder="Min" className={clsx(fieldClass, 'py-1.5')} value={values.min} onChange={(e) => onChange({ min: e.target.value })} />
          <span className="text-muted" aria-hidden>–</span>
          <label className="sr-only" htmlFor="price-max">Maximum price in cedis</label>
          <input id="price-max" type="number" inputMode="decimal" min={0} placeholder="Max" className={clsx(fieldClass, 'py-1.5')} value={values.max} onChange={(e) => onChange({ max: e.target.value })} />
        </div>
      </fieldset>

      <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
        <input type="checkbox" className="h-4 w-4 accent-upsa-blue-700" checked={values.inStockOnly} onChange={(e) => onChange({ inStockOnly: e.target.checked })} />
        In stock only
      </label>
    </div>
  );
}

export const SORT_LABELS: Record<SortKey, string> = {
  relevance: 'Relevance',
  'name-asc': 'Name A–Z',
  'price-asc': 'Price: low to high',
  'price-desc': 'Price: high to low',
};

export function SortSelect({ value, onChange, hasQuery }: { value: SortKey; onChange: (s: SortKey) => void; hasQuery: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <label htmlFor="sort" className="text-sm font-medium text-muted">Sort</label>
      <select id="sort" className={clsx(fieldClass, 'w-auto py-1.5 text-sm')} value={value} onChange={(e) => onChange(e.target.value as SortKey)}>
        {(Object.keys(SORT_LABELS) as SortKey[])
          .filter((k) => k !== 'relevance' || hasQuery)
          .map((k) => (
            <option key={k} value={k}>{SORT_LABELS[k]}</option>
          ))}
      </select>
    </div>
  );
}
