import { CheckCircle2, Smartphone, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { MoMoNetwork } from '../../types';
import { formatGHS } from '../../lib/money';
import { maskPhone } from '../../lib/phone';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Spinner } from '../ui/misc';

type Phase = 'waiting' | 'success' | 'failed';

interface Props {
  open: boolean;
  network: MoMoNetwork;
  number: string;
  amountPesewas: number;
  onSuccess: () => void;
  onClose: () => void;
}

/** Simulated Mobile Money prompt: 3 s "approve on your phone" → success, with a demo failure path. */
export function MoMoModal({ open, network, number, amountPesewas, onSuccess, onClose }: Props) {
  const [phase, setPhase] = useState<Phase>('waiting');
  const [attempt, setAttempt] = useState(0);
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setPhase('waiting');
  }

  useEffect(() => {
    if (!open || phase !== 'waiting') return;
    const t = setTimeout(() => setPhase('success'), 3000);
    return () => clearTimeout(t);
  }, [open, phase, attempt]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissable={phase !== 'waiting'}
      size="sm"
      title={`${network} Mobile Money (demo)`}
      footer={
        phase === 'success' ? (
          <Button data-autofocus onClick={onSuccess}>Continue</Button>
        ) : phase === 'failed' ? (
          <>
            <Button variant="secondary" onClick={onClose}>Change details</Button>
            <Button
              data-autofocus
              onClick={() => {
                setAttempt((a) => a + 1);
                setPhase('waiting');
              }}
            >
              Retry
            </Button>
          </>
        ) : undefined
      }
    >
      <div className="flex flex-col items-center gap-3 py-2 text-center" aria-live="polite">
        {phase === 'waiting' && (
          <>
            <div className="relative">
              <Smartphone className="h-14 w-14 text-upsa-blue-700" aria-hidden />
            </div>
            <p className="font-semibold">A payment prompt has been sent to {maskPhone(number)}.</p>
            <p className="text-sm text-muted">Approve {formatGHS(amountPesewas)} on your phone…</p>
            <Spinner label="Waiting for approval" className="h-8 w-8" />
            <p className="rounded-lg bg-upsa-gold-100 px-3 py-1 text-xs font-semibold text-upsa-blue-900">DEMO: no real money is charged</p>
            <button type="button" onClick={() => setPhase('failed')} className="text-xs font-medium text-muted underline hover:text-rx-red">
              Simulate failure
            </button>
          </>
        )}
        {phase === 'success' && (
          <>
            <CheckCircle2 className="h-14 w-14 text-otc-green" aria-hidden />
            <p className="font-semibold">Payment approved (demo)</p>
            <p className="text-sm text-muted">{formatGHS(amountPesewas)} authorised from {maskPhone(number)}.</p>
          </>
        )}
        {phase === 'failed' && (
          <>
            <XCircle className="h-14 w-14 text-rx-red" aria-hidden />
            <p className="font-semibold">Payment was not approved</p>
            <p className="text-sm text-muted">The prompt timed out or was declined. Check your number and balance, then try again.</p>
          </>
        )}
      </div>
    </Modal>
  );
}
