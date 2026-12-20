/** Money is stored as integer pesewas (100 pesewas = GH₵ 1). */

export const CURRENCY_PREFIX = 'GH₵';

/** Convert a cedi amount (number or string like "12.5") to integer pesewas. */
export function toPesewas(cedis: number | string): number {
  const n = typeof cedis === 'string' ? Number(cedis.replace(/[^0-9.-]/g, '')) : cedis;
  if (!Number.isFinite(n)) return 0;
  // Round via string to avoid 1.005 * 100 = 100.49999 float issues.
  return Math.round(Number(`${n}e2`));
}

/** Convert integer pesewas to a cedi number (for inputs). */
export function fromPesewas(pesewas: number): number {
  return Math.round(pesewas) / 100;
}

function groupThousands(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** Format pesewas as "GH₵ 1,250.00". Negative values render as "-GH₵ 4.00". */
export function formatGHS(pesewas: number): string {
  const rounded = Math.round(pesewas);
  const sign = rounded < 0 ? '-' : '';
  const abs = Math.abs(rounded);
  const cedis = Math.floor(abs / 100);
  const pes = abs % 100;
  return `${sign}${CURRENCY_PREFIX} ${groupThousands(cedis)}.${String(pes).padStart(2, '0')}`;
}

export function sumPesewas(values: number[]): number {
  return values.reduce((a, b) => a + Math.round(b), 0);
}
