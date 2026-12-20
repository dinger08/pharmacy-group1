import { X } from 'lucide-react';
import { useState, type FormEvent, type KeyboardEvent } from 'react';
import type { Category, DosageForm, Medicine } from '../../types';
import { fromPesewas, toPesewas } from '../../lib/money';
import { DEFAULT_LOW_STOCK_THRESHOLD } from '../../lib/stock';
import { Button } from '../ui/Button';
import { FORM_LABEL } from '../ui/Icon';
import { fieldClass, Input, Select, Textarea } from '../ui/Input';

const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

interface Props {
  initial?: Medicine;
  categories: Category[];
  medicines: Medicine[];
  onSave: (m: Medicine) => void;
  onCancel: () => void;
}

type Errors = Partial<Record<'brandName' | 'genericName' | 'strength' | 'packSize' | 'price' | 'stock' | 'threshold' | 'expiryDate' | 'categoryId' | 'maxQty', string>>;

/** Add/edit form for every Medicine field, validated. */
export function InventoryForm({ initial, categories, medicines, onSave, onCancel }: Props) {
  const [f, setF] = useState({
    brandName: initial?.brandName ?? '',
    genericName: initial?.genericName ?? '',
    strength: initial?.strength ?? '',
    form: (initial?.form ?? 'tablet') as DosageForm,
    packSize: initial?.packSize ?? '',
    categoryId: initial?.categoryId ?? '',
    requiresPrescription: initial?.requiresPrescription ?? false,
    price: initial ? fromPesewas(initial.pricePesewas).toFixed(2) : '',
    stock: initial ? String(initial.stock) : '0',
    threshold: String(initial?.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD),
    expiryDate: initial?.expiryDate.slice(0, 10) ?? '',
    manufacturer: initial?.manufacturer ?? '',
    uses: initial?.uses.join('\n') ?? '',
    dosageGuide: initial?.dosageGuide ?? 'Adults: as directed on the pack or by your pharmacist.',
    sideEffects: initial?.sideEffects.join('\n') ?? '',
    warnings: initial?.warnings.join('\n') ?? '',
    symptomTags: initial?.symptomTags ?? [],
    alternativeIds: initial?.alternativeIds ?? [],
    maxQty: initial?.maxQtyPerOrder != null ? String(initial.maxQtyPerOrder) : '',
    active: initial?.active ?? true,
  });
  const [tagInput, setTagInput] = useState('');
  const [altFilter, setAltFilter] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));

  function addTag() {
    const t = tagInput.trim().toLowerCase();
    if (t && !f.symptomTags.includes(t)) set('symptomTags', [...f.symptomTags, t]);
    setTagInput('');
  }
  function onTagKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag();
    } else if (e.key === 'Backspace' && !tagInput && f.symptomTags.length) {
      set('symptomTags', f.symptomTags.slice(0, -1));
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const err: Errors = {};
    if (!f.brandName.trim()) err.brandName = 'Brand name is required.';
    if (!f.genericName.trim()) err.genericName = 'Generic name is required.';
    if (!f.strength.trim()) err.strength = 'Strength is required.';
    if (!f.packSize.trim()) err.packSize = 'Pack size is required.';
    if (!f.categoryId) err.categoryId = 'Choose a category.';
    const price = toPesewas(f.price);
    if (!(price > 0)) err.price = 'Price must be more than GH₵ 0.00.';
    if (!/^\d+$/.test(f.stock.trim())) err.stock = 'Stock must be a whole number, 0 or more.';
    if (!/^\d+$/.test(f.threshold.trim())) err.threshold = 'Threshold must be a whole number.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.expiryDate)) err.expiryDate = 'Expiry date is required.';
    if (f.maxQty && !/^[1-9]\d*$/.test(f.maxQty.trim())) err.maxQty = 'Use a whole number above 0, or leave blank for the default (10).';
    setErrors(err);
    if (Object.keys(err).length) return;

    let id = initial?.id;
    if (!id) {
      const base = slug(`${f.brandName} ${f.strength}`) || 'medicine';
      id = base;
      for (let i = 2; medicines.some((m) => m.id === id); i++) id = `${base}-${i}`;
    }
    onSave({
      id,
      brandName: f.brandName.trim(),
      genericName: f.genericName.trim(),
      strength: f.strength.trim(),
      form: f.form,
      packSize: f.packSize.trim(),
      categoryId: f.categoryId,
      requiresPrescription: f.requiresPrescription,
      pricePesewas: price,
      stock: Number(f.stock),
      lowStockThreshold: Number(f.threshold),
      expiryDate: f.expiryDate,
      manufacturer: f.manufacturer.trim() || 'Unknown',
      imageUrl: initial?.imageUrl,
      uses: lines(f.uses),
      dosageGuide: f.dosageGuide.trim(),
      sideEffects: lines(f.sideEffects),
      warnings: lines(f.warnings),
      symptomTags: f.symptomTags,
      alternativeIds: f.alternativeIds.filter((a) => a !== id),
      maxQtyPerOrder: f.maxQty ? Number(f.maxQty) : undefined,
      active: f.active,
    });
  }

  const altOptions = medicines.filter((m) => m.id !== initial?.id && `${m.brandName} ${m.genericName}`.toLowerCase().includes(altFilter.toLowerCase()));

  return (
    <form id="inventory-form" onSubmit={submit} className="space-y-5" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Brand name" required value={f.brandName} onChange={(e) => set('brandName', e.target.value)} error={errors.brandName} data-autofocus />
        <Input label="Generic name" required value={f.genericName} onChange={(e) => set('genericName', e.target.value)} error={errors.genericName} />
        <Input label="Strength" required placeholder="500 mg" value={f.strength} onChange={(e) => set('strength', e.target.value)} error={errors.strength} />
        <Select label="Dosage form" required value={f.form} onChange={(e) => set('form', e.target.value as DosageForm)}>
          {(Object.keys(FORM_LABEL) as DosageForm[]).map((k) => <option key={k} value={k}>{FORM_LABEL[k]}</option>)}
        </Select>
        <Input label="Pack size" required placeholder="24 tablets" value={f.packSize} onChange={(e) => set('packSize', e.target.value)} error={errors.packSize} />
        <Select label="Category" required value={f.categoryId} onChange={(e) => set('categoryId', e.target.value)} error={errors.categoryId}>
          <option value="">Choose…</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Input label="Price (GH₵)" required type="number" inputMode="decimal" min="0.01" step="0.01" value={f.price} onChange={(e) => set('price', e.target.value)} error={errors.price} />
        <Input label="Manufacturer" value={f.manufacturer} onChange={(e) => set('manufacturer', e.target.value)} />
        <Input label="Stock" required type="number" inputMode="numeric" min="0" step="1" value={f.stock} onChange={(e) => set('stock', e.target.value)} error={errors.stock} />
        <Input label="Low-stock threshold" required type="number" inputMode="numeric" min="0" step="1" value={f.threshold} onChange={(e) => set('threshold', e.target.value)} error={errors.threshold} />
        <Input label="Expiry date" required type="date" value={f.expiryDate} onChange={(e) => set('expiryDate', e.target.value)} error={errors.expiryDate} />
        <Input label="Max quantity per order" type="number" inputMode="numeric" min="1" placeholder="10 (default)" value={f.maxQty} onChange={(e) => set('maxQty', e.target.value)} error={errors.maxQty} />
      </div>

      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" className="h-5 w-5 accent-rx-red" checked={f.requiresPrescription} onChange={(e) => set('requiresPrescription', e.target.checked)} />
          Prescription only (Rx)
        </label>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" className="h-5 w-5 accent-upsa-blue-700" checked={f.active} onChange={(e) => set('active', e.target.checked)} />
          Visible in shop
        </label>
      </div>

      <div>
        <label htmlFor="tag-input" className="block text-sm font-medium">Symptom tags</label>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-300 bg-white p-2">
          {f.symptomTags.map((t) => (
            <span key={t} className="inline-flex items-center gap-1 rounded-full bg-upsa-blue-100 px-2.5 py-0.5 text-sm text-upsa-blue-900">
              {t}
              <button type="button" onClick={() => set('symptomTags', f.symptomTags.filter((x) => x !== t))} className="rounded-full hover:bg-upsa-blue-700 hover:text-white" aria-label={`Remove tag ${t}`}>
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
          <input id="tag-input" className="min-w-32 flex-1 border-0 p-1 text-sm outline-none" placeholder="Type and press Enter" value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={onTagKey} onBlur={addTag} />
        </div>
      </div>

      <Textarea label="Uses (one per line)" rows={2} value={f.uses} onChange={(e) => set('uses', e.target.value)} />
      <Textarea label="Dosage guide (general, label-style only)" rows={2} value={f.dosageGuide} onChange={(e) => set('dosageGuide', e.target.value)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Textarea label="Side effects (one per line)" rows={3} value={f.sideEffects} onChange={(e) => set('sideEffects', e.target.value)} />
        <Textarea label="Warnings (one per line)" rows={3} value={f.warnings} onChange={(e) => set('warnings', e.target.value)} />
      </div>

      <fieldset>
        <legend className="text-sm font-medium">Generic alternatives ({f.alternativeIds.length} selected)</legend>
        <label htmlFor="alt-filter" className="sr-only">Filter alternatives</label>
        <input id="alt-filter" className={`${fieldClass} mt-1 py-1.5 text-sm`} placeholder="Filter by name…" value={altFilter} onChange={(e) => setAltFilter(e.target.value)} />
        <div className="mt-2 max-h-40 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2">
          {altOptions.map((m) => (
            <label key={m.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4 accent-upsa-blue-700"
                checked={f.alternativeIds.includes(m.id)}
                onChange={(e) => set('alternativeIds', e.target.checked ? [...f.alternativeIds, m.id] : f.alternativeIds.filter((x) => x !== m.id))}
              />
              {m.brandName} {m.strength} <span className="text-muted">({m.genericName})</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit">{initial ? 'Save changes' : 'Add medicine'}</Button>
      </div>
    </form>
  );
}
