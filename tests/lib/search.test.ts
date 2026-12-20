import { DEFAULT_FILTERS, normalize, scoreMedicine, searchMedicines, SCORE } from '../../src/lib/search';
import { NOW, med } from '../fixtures';

const meds = [
  med({ id: 'panadol', brandName: 'Panadol', genericName: 'Paracetamol', pricePesewas: 1800, symptomTags: ['headache', 'fever', 'body pain'] }),
  med({ id: 'para', brandName: 'M&G Paracetamol', genericName: 'Paracetamol', pricePesewas: 600, symptomTags: ['fever'] }),
  med({ id: 'brufen', brandName: 'Brufen', genericName: 'Ibuprofen', pricePesewas: 2800, symptomTags: ['pain', 'fever', 'inflammation'] }),
  med({ id: 'amoxil', brandName: 'Amoxil', genericName: 'Amoxicillin', form: 'capsule', requiresPrescription: true, categoryId: 'antibiotics', pricePesewas: 4500, symptomTags: ['bacterial infection'] }),
  med({ id: 'ors', brandName: 'ORS', genericName: 'Oral Rehydration Salts', form: 'sachet', categoryId: 'digestive', pricePesewas: 1000, stock: 0, symptomTags: ['diarrhoea', 'dehydration'] }),
  med({ id: 'hidden', brandName: 'Hiddenol', genericName: 'Paracetamol', active: false, symptomTags: ['fever'] }),
  med({ id: 'expired', brandName: 'Oldmol', genericName: 'Paracetamol', expiryDate: '2026-12-01', symptomTags: ['fever'] }),
];

const f = (over: Partial<typeof DEFAULT_FILTERS> = {}) => ({ ...DEFAULT_FILTERS, inStockOnly: false, ...over });
const ids = (r: { id: string }[]) => r.map((m) => m.id);

describe('normalize', () => {
  it('lowercases, strips accents and collapses spaces', () => {
    expect(normalize('  Paracétamol   500 ')).toBe('paracetamol 500');
  });
});

describe('search', () => {
  it('matches brand, generic and symptom tags', () => {
    expect(ids(searchMedicines(meds, f({ q: 'brufen' }), 'relevance', NOW))).toEqual(['brufen']);
    expect(ids(searchMedicines(meds, f({ q: 'ibuprofen' }), 'relevance', NOW))).toEqual(['brufen']);
    expect(ids(searchMedicines(meds, f({ q: 'diarrhoea' }), 'relevance', NOW))).toEqual(['ors']);
  });

  it('is case and accent insensitive and ignores extra spaces', () => {
    expect(ids(searchMedicines(meds, f({ q: '  AMOXÍL ' }), 'relevance', NOW))).toEqual(['amoxil']);
  });

  it('supports partial words', () => {
    const r = ids(searchMedicines(meds, f({ q: 'para' }), 'relevance', NOW));
    expect(r).toEqual(expect.arrayContaining(['panadol', 'para']));
    expect(ids(searchMedicines(meds, f({ q: 'amox' }), 'relevance', NOW))).toEqual(['amoxil']);
  });

  it('ranks exact brand > exact generic > startsWith > symptom > contains', () => {
    expect(scoreMedicine(meds[0], 'panadol')).toBe(SCORE.exactBrand);
    expect(scoreMedicine(meds[0], 'paracetamol')).toBe(SCORE.exactGeneric);
    expect(scoreMedicine(meds[0], 'pan')).toBe(SCORE.startsWith);
    expect(scoreMedicine(meds[0], 'headache')).toBe(SCORE.symptom);
    expect(scoreMedicine(meds[0], 'nado')).toBe(SCORE.contains);
    expect(scoreMedicine(meds[0], 'zzz')).toBe(0);
  });

  it('orders results by relevance', () => {
    // "fever": both paracetamols & brufen match via symptom; "panadol" exact brand first
    const r = ids(searchMedicines(meds, f({ q: 'panadol' }), 'relevance', NOW));
    expect(r[0]).toBe('panadol');
    const r2 = ids(searchMedicines(meds, f({ q: 'paracetamol' }), 'relevance', NOW));
    // panadol: exact generic (90); M&G Paracetamol: exact generic too (90) -> name tie-break
    expect(r2).toEqual(['para', 'panadol']);
  });

  it('matches multi-word queries word by word', () => {
    expect(ids(searchMedicines(meds, f({ q: 'fever brufen' }), 'relevance', NOW))).toEqual(['brufen']);
  });

  it('combines filters', () => {
    expect(ids(searchMedicines(meds, f({ rx: 'rx' }), 'name-asc', NOW))).toEqual(['amoxil']);
    expect(ids(searchMedicines(meds, f({ rx: 'otc', q: 'fever' }), 'price-asc', NOW))).toEqual(['para', 'panadol', 'brufen']);
    expect(ids(searchMedicines(meds, f({ forms: ['sachet', 'capsule'] }), 'name-asc', NOW))).toEqual(['amoxil', 'ors']);
    expect(ids(searchMedicines(meds, f({ minPricePesewas: 1000, maxPricePesewas: 2000 }), 'price-asc', NOW))).toEqual(['ors', 'panadol']);
    expect(ids(searchMedicines(meds, f({ categoryId: 'digestive' }), 'name-asc', NOW))).toEqual(['ors']);
  });

  it('in-stock filter hides out-of-stock items', () => {
    expect(ids(searchMedicines(meds, { ...DEFAULT_FILTERS, q: 'ors' }, 'relevance', NOW))).toEqual([]);
  });

  it('sorts by price descending', () => {
    expect(ids(searchMedicines(meds, f({ q: 'fever' }), 'price-desc', NOW))).toEqual(['brufen', 'panadol', 'para']);
  });

  it('never shows inactive or expired medicines', () => {
    const all = ids(searchMedicines(meds, f(), 'name-asc', NOW));
    expect(all).not.toContain('hidden');
    expect(all).not.toContain('expired');
  });
});
