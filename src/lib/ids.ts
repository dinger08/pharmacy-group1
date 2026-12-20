/** Random source is injectable so tests are deterministic. */
export type Rng = () => number;

const PICKUP_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L

function pad(n: number, len: number) {
  return String(n).padStart(len, '0');
}

/** Order ID "G1-YYMMDD-####" (date in Accra/UTC), unique among existing IDs. */
export function generateOrderId(date: Date, existing: Iterable<string> = [], rng: Rng = Math.random): string {
  const taken = new Set(existing);
  const ymd = `${pad(date.getUTCFullYear() % 100, 2)}${pad(date.getUTCMonth() + 1, 2)}${pad(date.getUTCDate(), 2)}`;
  for (let i = 0; i < 10000; i++) {
    const id = `G1-${ymd}-${pad(Math.floor(rng() * 10000), 4)}`;
    if (!taken.has(id)) return id;
  }
  throw new Error('Could not generate a unique order ID');
}

export function generatePickupCode(rng: Rng = Math.random): string {
  let code = '';
  for (let i = 0; i < 6; i++) code += PICKUP_ALPHABET[Math.floor(rng() * PICKUP_ALPHABET.length)];
  return code;
}

export function generateId(prefix: string, rng: Rng = Math.random): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(rng() * 1e8).toString(36)}`;
}

export function paymentReference(rng: Rng = Math.random): string {
  return `DEMO-${Math.floor(rng() * 1e10).toString(36).toUpperCase().padStart(7, '0')}`;
}
