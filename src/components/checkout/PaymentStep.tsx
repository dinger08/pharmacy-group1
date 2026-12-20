import clsx from 'clsx';
import { Banknote, CheckCircle2, CreditCard, Smartphone } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import type { FulfilmentMethod, MoMoNetwork, PaymentMethod } from '../../types';
import { checkMoMoNumber, NETWORK_PREFIXES } from '../../lib/phone';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { InfoBox } from '../ui/misc';
import { MoMoModal } from './MoMoModal';

export interface PaymentState {
  method: PaymentMethod;
  network: MoMoNetwork;
  momoNumber: string;
  /** True once MoMo was approved or the demo card was accepted. Cash needs no authorisation. */
  authorised: boolean;
}

export const TEST_CARD = '4242424242424242';

/** Validates the demo card. Pure, so values never need to live in React state. */
export function validateDemoCard(number: string, expiry: string, cvv: string, now = new Date()): string | null {
  if (number.replace(/[\s-]/g, '') !== TEST_CARD) return 'Demo only: use the test card number 4242 4242 4242 4242.';
  const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(expiry.trim());
  if (!m) return 'Enter expiry as MM/YY.';
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return 'Expiry month must be 01–12.';
  const endOfMonth = new Date(Date.UTC(year, month, 1));
  if (endOfMonth.getTime() <= now.getTime()) return 'Expiry date must be in the future.';
  if (!/^\d{3}$/.test(cvv.trim())) return 'CVV must be 3 digits.';
  return null;
}

const NETWORKS: MoMoNetwork[] = ['MTN', 'Telecel', 'AirtelTigo'];

interface Props {
  value: PaymentState;
  onChange: (v: PaymentState) => void;
  fulfilment: FulfilmentMethod;
  totalPesewas: number;
  onDone: () => void;
}

export function PaymentStep({ value, onChange, fulfilment, totalPesewas, onDone }: Props) {
  const [momoOpen, setMomoOpen] = useState(false);
  const [momoTouched, setMomoTouched] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);
  const radioName = useId();
  const momo = checkMoMoNumber(value.momoNumber, value.network);

  const methods: { id: PaymentMethod; label: string; desc: string; icon: typeof Smartphone }[] = [
    { id: 'momo', label: 'Mobile Money', desc: 'MTN, Telecel or AirtelTigo', icon: Smartphone },
    { id: 'card', label: 'Card (demo)', desc: 'Test card only', icon: CreditCard },
    { id: 'cash', label: fulfilment === 'pickup' ? 'Cash on pickup' : 'Cash on delivery', desc: 'Pay when you receive it', icon: Banknote },
  ];

  function setMethod(method: PaymentMethod) {
    onChange({ ...value, method, authorised: false });
    setCardError(null);
  }

  /** Card fields are uncontrolled: read once on submit, validated, then the form is reset. Nothing is stored. */
  function onCardSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const err = validateDemoCard(String(data.get('cc-number') ?? ''), String(data.get('cc-exp') ?? ''), String(data.get('cc-csc') ?? ''));
    form.reset();
    if (err) {
      setCardError(err);
      return;
    }
    setCardError(null);
    onChange({ ...value, authorised: true });
  }

  return (
    <div className="space-y-5">
      <p className="rounded-xl bg-upsa-gold-500 px-4 py-3 text-center text-sm font-bold uppercase tracking-wide text-upsa-blue-900">DEMO: no real money is charged</p>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Payment method</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {methods.map(({ id, label, desc, icon: I }) => (
            <label
              key={id}
              className={clsx(
                'flex cursor-pointer items-start gap-3 rounded-xl border-2 bg-white p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-upsa-gold-500',
                value.method === id ? 'border-upsa-blue-700 bg-upsa-blue-100/50' : 'border-slate-200 hover:border-upsa-blue-700/50',
              )}
            >
              <input type="radio" name={radioName} className="sr-only" checked={value.method === id} onChange={() => setMethod(id)} />
              <I className="mt-0.5 h-5 w-5 text-upsa-blue-700" aria-hidden />
              <span>
                <span className="block text-sm font-semibold">{label}</span>
                <span className="block text-xs text-muted">{desc}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {value.method === 'momo' && (
        <div className="space-y-4">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Network</legend>
            <div className="flex flex-wrap gap-2">
              {NETWORKS.map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={value.network === n}
                  onClick={() => onChange({ ...value, network: n, authorised: false })}
                  className={clsx(
                    'rounded-lg border px-4 py-2 text-sm font-semibold',
                    value.network === n ? 'border-upsa-blue-900 bg-upsa-blue-900 text-white' : 'border-slate-300 bg-white hover:bg-upsa-blue-100',
                  )}
                >
                  {n}
                </button>
              ))}
            </div>
            <p className="mt-1 text-xs text-muted">{value.network} prefixes: {NETWORK_PREFIXES[value.network].join(', ')}</p>
          </fieldset>
          <Input
            label="Mobile Money number"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder="024 123 4567"
            value={value.momoNumber}
            onChange={(e) => onChange({ ...value, momoNumber: e.target.value, authorised: false })}
            onBlur={() => setMomoTouched(true)}
            error={momoTouched && value.momoNumber && !momo.valid ? momo.error : undefined}
            warning={momo.networkMismatch ? `This looks like a ${momo.network} number, but you chose ${value.network}. You can still continue.` : undefined}
          />
          {value.authorised ? (
            <InfoBox tone="green" icon={<CheckCircle2 className="h-5 w-5 text-otc-green" />}>
              MoMo payment approved (demo). You can review your order now.
            </InfoBox>
          ) : (
            <Button
              onClick={() => {
                setMomoTouched(true);
                if (momo.valid) setMomoOpen(true);
              }}
            >
              <Smartphone className="h-4 w-4" aria-hidden /> Send payment prompt
            </Button>
          )}
          <MoMoModal
            open={momoOpen}
            network={value.network}
            number={momo.normalized || value.momoNumber}
            amountPesewas={totalPesewas}
            onClose={() => setMomoOpen(false)}
            onSuccess={() => {
              setMomoOpen(false);
              onChange({ ...value, authorised: true });
              onDone();
            }}
          />
        </div>
      )}

      {value.method === 'card' &&
        (value.authorised ? (
          <InfoBox tone="green" icon={<CheckCircle2 className="h-5 w-5 text-otc-green" />}>
            Demo card accepted. Card details were discarded and are not stored anywhere.
          </InfoBox>
        ) : (
          <form onSubmit={onCardSubmit} className="space-y-4 rounded-xl border-2 border-dashed border-upsa-gold-500 bg-upsa-gold-100/50 p-4" autoComplete="off" noValidate>
            <p className="text-sm font-bold text-upsa-blue-900">DEMO CARD FORM: only the test number 4242 4242 4242 4242 works. Never enter a real card.</p>
            <Input label="Card number" name="cc-number" inputMode="numeric" autoComplete="off" placeholder="4242 4242 4242 4242" defaultValue="" />
            <div className="grid grid-cols-2 gap-4">
              <Input label="Expiry (MM/YY)" name="cc-exp" inputMode="numeric" autoComplete="off" placeholder="12/28" defaultValue="" />
              <Input label="CVV" name="cc-csc" inputMode="numeric" autoComplete="off" placeholder="123" maxLength={3} defaultValue="" />
            </div>
            {cardError && <p className="text-sm font-medium text-rx-red" role="alert">{cardError}</p>}
            <Button type="submit">
              <CreditCard className="h-4 w-4" aria-hidden /> Use demo card
            </Button>
          </form>
        ))}

      {value.method === 'cash' && (
        <InfoBox>
          You'll pay in cash {fulfilment === 'pickup' ? 'when you collect your order' : 'when your order is delivered'}. The order stays unpaid until then.
        </InfoBox>
      )}
    </div>
  );
}
