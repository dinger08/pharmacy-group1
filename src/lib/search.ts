import type { DosageForm, Medicine } from '../types';
import { isExpired } from './stock';

export type RxFilter = 'all' | 'rx' | 'otc';
export type SortKey = 'relevance' | 'name-asc' | 'price-asc' | 'price-desc';

export interface CatalogueFilters {
  q: string;
  categoryId?: string;
  rx: RxFilter;
  forms: DosageForm[];
  minPricePesewas?: number;
  maxPricePesewas?: number;
  inStockOnly: boolean;
}

export const DEFAULT_FILTERS: CatalogueFilters = {
  q: '',
  rx: 'all',
  forms: [],
  inStockOnly: true,
};

/** Lower-case, strip accents, collapse whitespace. */
export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export const SCORE = {
  exactBrand: 100,
  exactGeneric: 90,
  startsWith: 70,
  symptom: 50,
  contains: 30,
} as const;

function startsWithAnyWord(text: string, q: string): boolean {
  if (text.startsWith(q)) return true;
  return text.split(/[\s\-/(),]+/).some((w) => w.startsWith(q));
}

/** Score a single normalised query (no tokenising). 0 = no match. */
function scoreTerm(med: Medicine, q: string): number {
  const brand = normalize(med.brandName);
  const generic = normalize(med.genericName);
  if (brand === q) return SCORE.exactBrand;
  if (generic === q) return SCORE.exactGeneric;
  if (startsWithAnyWord(brand, q) || startsWithAnyWord(generic, q)) return SCORE.startsWith;
  const tags = med.symptomTags.map(normalize);
  if (tags.some((t) => t === q || startsWithAnyWord(t, q))) return SCORE.symptom;
  if (brand.includes(q) || generic.includes(q) || tags.some((t) => t.includes(q))) return SCORE.contains;
  return 0;
}

/**
 * Relevance score for a query. Ranking: exact brand > exact generic > startsWith > symptom tag > contains.
 * Multi-word queries that don't match as a phrase match if every word matches something.
 */
export function scoreMedicine(med: Medicine, query: string): number {
  const q = normalize(query);
  if (!q) return 1;
  const whole = scoreTerm(med, q);
  if (whole > 0) return whole;
  const tokens = q.split(' ');
  if (tokens.length < 2) return 0;
  const scores = tokens.map((t) => scoreTerm(med, t));
  if (scores.some((s) => s === 0)) return 0;
  return Math.min(...scores) - 1; // slightly below an equivalent phrase match
}

/** Customers never see hidden or expired medicines. */
export function isCustomerVisible(med: Medicine, now: Date = new Date()): boolean {
  return med.active && !isExpired(med, now);
}

export function searchMedicines(
  medicines: Medicine[],
  filters: CatalogueFilters,
  sort: SortKey = 'relevance',
  now: Date = new Date(),
): Medicine[] {
  const scored: { med: Medicine; score: number }[] = [];
  for (const med of medicines) {
    if (!isCustomerVisible(med, now)) continue;
    if (filters.categoryId && med.categoryId !== filters.categoryId) continue;
    if (filters.rx === 'rx' && !med.requiresPrescription) continue;
    if (filters.rx === 'otc' && med.requiresPrescription) continue;
    if (filters.forms.length > 0 && !filters.forms.includes(med.form)) continue;
    if (filters.minPricePesewas != null && med.pricePesewas < filters.minPricePesewas) continue;
    if (filters.maxPricePesewas != null && med.pricePesewas > filters.maxPricePesewas) continue;
    if (filters.inStockOnly && med.stock <= 0) continue;
    const score = scoreMedicine(med, filters.q);
    if (score <= 0) continue;
    scored.push({ med, score });
  }

  const byName = (a: Medicine, b: Medicine) =>
    a.brandName.localeCompare(b.brandName) || a.strength.localeCompare(b.strength);

  const effectiveSort: SortKey = sort === 'relevance' && !normalize(filters.q) ? 'name-asc' : sort;
  scored.sort((a, b) => {
    switch (effectiveSort) {
      case 'relevance':
        return b.score - a.score || byName(a.med, b.med);
      case 'price-asc':
        return a.med.pricePesewas - b.med.pricePesewas || byName(a.med, b.med);
      case 'price-desc':
        return b.med.pricePesewas - a.med.pricePesewas || byName(a.med, b.med);
      case 'name-asc':
      default:
        return byName(a.med, b.med);
    }
  });
  return scored.map((s) => s.med);
}
