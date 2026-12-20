import type { MoMoNetwork } from '../types';

export const NETWORK_PREFIXES: Record<MoMoNetwork, string[]> = {
  MTN: ['024', '025', '053', '054', '055', '059'],
  Telecel: ['020', '050'],
  AirtelTigo: ['026', '027', '056', '057'],
};

/** Strip spaces/dashes and convert +233 / 233 forms to local 0XXXXXXXXX. */
export function normalizePhone(raw: string): string {
  let s = raw.replace(/[\s\-().]/g, '');
  if (s.startsWith('+233')) s = `0${s.slice(4)}`;
  else if (s.startsWith('233') && s.length === 12) s = `0${s.slice(3)}`;
  return s;
}

export function networkForNumber(num: string): MoMoNetwork | undefined {
  const prefix = normalizePhone(num).slice(0, 3);
  return (Object.keys(NETWORK_PREFIXES) as MoMoNetwork[]).find((n) => NETWORK_PREFIXES[n].includes(prefix));
}

export interface PhoneValidation {
  valid: boolean;
  normalized: string;
  network?: MoMoNetwork;
  error?: string;
}

/** Ghana number: 10 digits, starts with 0, known network prefix. */
export function validateGhanaPhone(raw: string): PhoneValidation {
  const normalized = normalizePhone(raw);
  if (!normalized) return { valid: false, normalized, error: 'Enter a phone number.' };
  if (!/^\d+$/.test(normalized)) return { valid: false, normalized, error: 'Use digits only.' };
  if (!normalized.startsWith('0')) return { valid: false, normalized, error: 'Number must start with 0.' };
  if (normalized.length !== 10) return { valid: false, normalized, error: 'Number must be 10 digits.' };
  const network = networkForNumber(normalized);
  if (!network) return { valid: false, normalized, error: 'Unknown Ghana network prefix.' };
  return { valid: true, normalized, network };
}

export interface MoMoCheck extends PhoneValidation {
  /** True when the number is valid but belongs to a different network than chosen (warn, don't block). */
  networkMismatch: boolean;
}

export function checkMoMoNumber(raw: string, chosen: MoMoNetwork): MoMoCheck {
  const v = validateGhanaPhone(raw);
  return { ...v, networkMismatch: v.valid && v.network !== chosen };
}

/** "0241234589" -> "024•••••89" */
export function maskPhone(num: string): string {
  const n = normalizePhone(num);
  if (n.length < 5) return n;
  return `${n.slice(0, 3)}${'•'.repeat(n.length - 5)}${n.slice(-2)}`;
}
