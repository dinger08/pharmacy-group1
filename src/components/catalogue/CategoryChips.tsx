import clsx from 'clsx';
import type { Category } from '../../types';
import { Icon } from '../ui/Icon';

export function CategoryChips({ categories, value, onChange }: { categories: Category[]; value?: string; onChange: (id?: string) => void }) {
  const chip = (active: boolean) =>
    clsx(
      'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
      active ? 'border-upsa-blue-900 bg-upsa-blue-900 text-white' : 'border-slate-300 bg-white text-ink hover:border-upsa-blue-700 hover:bg-upsa-blue-100',
    );
  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Categories">
      <button type="button" className={chip(!value)} aria-pressed={!value} onClick={() => onChange(undefined)}>
        All
      </button>
      {categories.map((c) => (
        <button key={c.id} type="button" className={chip(value === c.id)} aria-pressed={value === c.id} onClick={() => onChange(value === c.id ? undefined : c.id)}>
          <Icon name={c.icon} className="h-4 w-4" />
          {c.name}
        </button>
      ))}
    </div>
  );
}
