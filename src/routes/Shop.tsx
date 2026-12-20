import clsx from 'clsx';
import { SearchX, SlidersHorizontal, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { DosageForm } from '../types';
import { CategoryChips } from '../components/catalogue/CategoryChips';
import { FilterPanel, SortSelect, type FilterValues } from '../components/catalogue/FilterPanel';
import { ProductCard } from '../components/catalogue/ProductCard';
import { Button } from '../components/ui/Button';
import { EmptyState, PageHeader } from '../components/ui/misc';
import { toPesewas } from '../lib/money';
import { isCustomerVisible, normalize, searchMedicines, type RxFilter, type SortKey } from '../lib/search';
import { useCatalogueStore } from '../store/catalogueStore';

const SUGGESTIONS = ['fever', 'cough', 'malaria', 'headache', 'diarrhoea', 'vitamin'];
const SORTS: SortKey[] = ['relevance', 'name-asc', 'price-asc', 'price-desc'];

export default function Shop() {
  const medicines = useCatalogueStore((s) => s.medicines);
  const categories = useCatalogueStore((s) => s.categories);
  const [params, setParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);

  const q = params.get('q') ?? '';
  const cat = params.get('cat') ?? undefined;
  const rxParam = params.get('rx');
  const rx: RxFilter = rxParam === 'rx' || rxParam === 'otc' ? rxParam : 'all';
  const formParam = params.get('form') ?? '';
  const forms = useMemo(() => formParam.split(',').filter(Boolean) as DosageForm[], [formParam]);
  const min = params.get('min') ?? '';
  const max = params.get('max') ?? '';
  const inStockOnly = params.get('stock') !== 'all';
  const sortParam = params.get('sort') as SortKey | null;
  const hasQuery = normalize(q).length > 0;
  const sort: SortKey =
    sortParam && SORTS.includes(sortParam) ? (sortParam === 'relevance' && !hasQuery ? 'name-asc' : sortParam) : hasQuery ? 'relevance' : 'name-asc';

  function update(patch: Record<string, string | undefined>) {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined || v === '') next.delete(k);
      else next.set(k, v);
    }
    setParams(next, { replace: true });
  }

  function onFilterChange(v: Partial<FilterValues>) {
    update({
      ...(v.rx !== undefined && { rx: v.rx === 'all' ? undefined : v.rx }),
      ...(v.forms !== undefined && { form: v.forms.join(',') || undefined }),
      ...(v.min !== undefined && { min: v.min }),
      ...(v.max !== undefined && { max: v.max }),
      ...(v.inStockOnly !== undefined && { stock: v.inStockOnly ? undefined : 'all' }),
    });
  }

  const results = useMemo(
    () =>
      searchMedicines(
        medicines,
        {
          q,
          categoryId: cat,
          rx,
          forms,
          minPricePesewas: min ? toPesewas(min) : undefined,
          maxPricePesewas: max ? toPesewas(max) : undefined,
          inStockOnly,
        },
        sort,
      ),
    [medicines, q, cat, rx, forms, min, max, inStockOnly, sort],
  );

  const availableForms = useMemo(
    () => [...new Set(medicines.filter((m) => isCustomerVisible(m)).map((m) => m.form))].sort() as DosageForm[],
    [medicines],
  );
  const activeFilterCount = (rx !== 'all' ? 1 : 0) + forms.length + (min ? 1 : 0) + (max ? 1 : 0) + (inStockOnly ? 0 : 1);
  const anyFilter = !!(q || cat || activeFilterCount);
  const catName = categories.find((c) => c.id === cat)?.name;

  const clearAll = () => setParams(new URLSearchParams(), { replace: true });

  return (
    <div>
      <PageHeader
        title={catName ?? 'Shop medicines'}
        subtitle={q ? <>Results for “<strong className="text-ink">{q}</strong>”</> : 'Search by brand, generic name or symptom.'}
      />

      <CategoryChips categories={categories} value={cat} onChange={(id) => update({ cat: id })} />

      <div className="mt-6 grid gap-6 lg:grid-cols-[16rem_1fr]">
        <aside className={clsx('rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 lg:block lg:self-start', showFilters ? 'block' : 'hidden')} aria-label="Filters">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-upsa-blue-900">Filters</h2>
            <button type="button" className="rounded p-1 text-muted hover:bg-slate-100 lg:hidden" onClick={() => setShowFilters(false)} aria-label="Hide filters">
              <X className="h-5 w-5" />
            </button>
          </div>
          <FilterPanel values={{ rx, forms, min, max, inStockOnly }} onChange={onFilterChange} availableForms={availableForms} />
        </aside>

        <section aria-label="Results">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="secondary" size="sm" className="lg:hidden" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
                <SlidersHorizontal className="h-4 w-4" aria-hidden /> Filters{activeFilterCount ? ` (${activeFilterCount})` : ''}
              </Button>
              <p className="text-sm text-muted" aria-live="polite">
                <strong className="text-ink">{results.length}</strong> {results.length === 1 ? 'medicine' : 'medicines'}
              </p>
              {anyFilter && (
                <button type="button" onClick={clearAll} className="text-sm font-semibold text-upsa-blue-700 hover:underline">
                  Clear filters
                </button>
              )}
            </div>
            <SortSelect value={sort} hasQuery={hasQuery} onChange={(s) => update({ sort: s })} />
          </div>

          {results.length === 0 ? (
            <EmptyState
              icon={<SearchX className="h-6 w-6" />}
              title="No medicines match"
              action={anyFilter && <Button variant="secondary" onClick={clearAll}>Clear all filters</Button>}
            >
              <p>
                Try a different spelling, a generic name, or a symptom.
                {inStockOnly && ' Some items may be hidden because they are out of stock.'}
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => (
                  <Link
                    key={s}
                    to={`/shop?q=${encodeURIComponent(s)}`}
                    className="rounded-full bg-upsa-blue-100 px-3 py-1 text-sm font-medium text-upsa-blue-900 hover:bg-upsa-blue-700 hover:text-white"
                  >
                    {s}
                  </Link>
                ))}
              </div>
            </EmptyState>
          ) : (
            <ul className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
              {results.map((m) => (
                <li key={m.id}>
                  <ProductCard med={m} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
