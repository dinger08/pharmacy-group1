import clsx from 'clsx';
import type { Medicine } from '../../types';
import { FORM_ICON } from '../ui/Icon';

const TINTS: Record<string, string> = {
  'pain-fever': 'from-rose-100 to-rose-50 text-rose-800',
  'cold-flu': 'from-sky-100 to-sky-50 text-sky-800',
  malaria: 'from-emerald-100 to-emerald-50 text-emerald-800',
  antibiotics: 'from-violet-100 to-violet-50 text-violet-800',
  digestive: 'from-orange-100 to-orange-50 text-orange-800',
  vitamins: 'from-yellow-100 to-yellow-50 text-yellow-900',
  'chronic-care': 'from-blue-100 to-blue-50 text-blue-900',
  'first-aid': 'from-teal-100 to-teal-50 text-teal-800',
};

/** Generated placeholder tile (category tint + form icon + brand name). No hot-linked images. */
export function MedicineImage({ med, className, size = 'md' }: { med: Medicine; className?: string; size?: 'sm' | 'md' | 'lg' }) {
  if (med.imageUrl) {
    return <img src={med.imageUrl} alt={`${med.brandName} ${med.strength}`} className={clsx('rounded-xl object-cover', className)} />;
  }
  const FormIcon = FORM_ICON[med.form];
  return (
    <div
      role="img"
      aria-label={`${med.brandName} ${med.strength} (${med.form})`}
      className={clsx('flex flex-col items-center justify-center gap-2 rounded-xl bg-gradient-to-br p-3 text-center', TINTS[med.categoryId] ?? 'from-slate-100 to-slate-50 text-slate-700', className)}
    >
      <FormIcon className={clsx(size === 'sm' ? 'h-6 w-6' : size === 'lg' ? 'h-16 w-16' : 'h-10 w-10')} aria-hidden />
      {size !== 'sm' && <span className={clsx('line-clamp-2 font-semibold leading-tight', size === 'lg' ? 'text-xl' : 'text-sm')}>{med.brandName}</span>}
    </div>
  );
}
