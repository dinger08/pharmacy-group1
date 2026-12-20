import clsx from 'clsx';
import { CheckCircle2, MapPin, Store, Truck } from 'lucide-react';
import { useId } from 'react';
import type { FulfilmentMethod } from '../../types';
import { deliveryZones } from '../../data/seed';
import { amountToFreeDelivery, deliveryFee, OPENING_HOURS_TEXT, qualifiesForFreeDelivery, STORE_ADDRESS } from '../../lib/delivery';
import { formatGHS } from '../../lib/money';
import { Input, Select, Textarea } from '../ui/Input';
import { InfoBox } from '../ui/misc';

export interface FulfilmentState {
  method: FulfilmentMethod;
  zoneId: string;
  address: string;
  landmark: string;
  phone: string;
}

export interface FulfilmentErrors {
  zoneId?: string;
  address?: string;
  phone?: string;
}

export function FulfilmentStep({ value, onChange, subtotalPesewas, errors }: { value: FulfilmentState; onChange: (v: FulfilmentState) => void; subtotalPesewas: number; errors: FulfilmentErrors }) {
  const name = useId();
  const zone = deliveryZones.find((z) => z.id === value.zoneId);
  const free = qualifiesForFreeDelivery(subtotalPesewas);

  const option = (id: FulfilmentMethod, label: string, desc: string, Icon: typeof Truck) => (
    <label
      className={clsx(
        'flex cursor-pointer items-start gap-3 rounded-xl border-2 bg-white p-4 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-upsa-gold-500',
        value.method === id ? 'border-upsa-blue-700 bg-upsa-blue-100/50' : 'border-slate-200 hover:border-upsa-blue-700/50',
      )}
    >
      <input type="radio" name={name} className="sr-only" checked={value.method === id} onChange={() => onChange({ ...value, method: id })} />
      <Icon className="mt-0.5 h-6 w-6 text-upsa-blue-700" aria-hidden />
      <span>
        <span className="block font-semibold">{label}</span>
        <span className="block text-sm text-muted">{desc}</span>
      </span>
    </label>
  );

  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">How would you like to get your order?</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {option('delivery', 'Delivery', free ? 'Free for this order' : 'Fee depends on your Accra zone', Truck)}
          {option('pickup', 'In-store pickup', 'Always free', Store)}
        </div>
      </fieldset>

      {value.method === 'delivery' ? (
        <div className="space-y-4">
          <Select label="Delivery zone" required value={value.zoneId} onChange={(e) => onChange({ ...value, zoneId: e.target.value })} error={errors.zoneId}>
            <option value="">Choose your area…</option>
            {deliveryZones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}: {formatGHS(z.feePesewas)} · {z.etaText}
              </option>
            ))}
          </Select>
          {zone && (
            <div className="rounded-xl bg-white p-3 text-sm ring-1 ring-slate-200" aria-live="polite">
              <p>
                Delivery fee:{' '}
                <strong className={free ? 'text-otc-green' : ''}>
                  {free ? <><s className="font-normal text-muted">{formatGHS(zone.feePesewas)}</s> Free</> : formatGHS(deliveryFee('delivery', zone, subtotalPesewas))}
                </strong>{' '}
                · ETA: <strong>{zone.etaText}</strong>
              </p>
            </div>
          )}
          {free ? (
            <InfoBox tone="green" icon={<CheckCircle2 className="h-5 w-5 text-otc-green" />}>Free delivery applied (orders of GH₵ 300.00 or more).</InfoBox>
          ) : (
            <p className="text-xs text-muted">Add {formatGHS(amountToFreeDelivery(subtotalPesewas))} more for free delivery.</p>
          )}
          <Textarea label="Delivery address" required rows={3} placeholder="House number, street, area" value={value.address} onChange={(e) => onChange({ ...value, address: e.target.value })} error={errors.address} />
          <Input label="Landmark or GhanaPost digital address (optional)" placeholder="e.g. near the Shell station, or GA-123-4567" value={value.landmark} onChange={(e) => onChange({ ...value, landmark: e.target.value })} />
          <Input label="Contact phone" type="tel" required autoComplete="tel" value={value.phone} onChange={(e) => onChange({ ...value, phone: e.target.value })} error={errors.phone} hint="The rider will call this number." />
        </div>
      ) : (
        <InfoBox icon={<MapPin className="h-5 w-5" />}>
          <p className="font-semibold">{STORE_ADDRESS}</p>
          <p className="mt-1">Opening hours: {OPENING_HOURS_TEXT.join(' · ')}</p>
          <p className="mt-1">You'll get a 6-character pickup code to show at the counter.</p>
        </InfoBox>
      )}
    </div>
  );
}
