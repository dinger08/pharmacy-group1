import { AlertTriangle, Database, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Card, InfoBox, PageHeader } from '../../components/ui/misc';
import { appKeys, APPROX_QUOTA_BYTES, readItem, resetDemoData, storageUsageBytes } from '../../lib/storage';

const kb = (b: number) => `${(b / 1024).toFixed(1)} KB`;

export default function Settings() {
  const [confirm, setConfirm] = useState(false);
  const [used] = useState(() => storageUsageBytes());
  const [keys] = useState(() => appKeys().sort().map((k) => ({ k, bytes: (k.length + (readItem(k)?.length ?? 0)) * 2 })));
  const pct = Math.min(100, (used / APPROX_QUOTA_BYTES) * 100);
  const nearLimit = pct >= 80;

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Settings" />

      <Card as="section" className="p-5">
        <h2 className="mb-1 flex items-center gap-2 text-lg text-upsa-blue-900"><Database className="h-5 w-5" aria-hidden /> Browser storage</h2>
        <p className="mb-3 text-sm text-muted">All demo data is saved in this browser's localStorage (about 5 MB limit). Prescription photos use the most space.</p>
        <p className="text-sm font-semibold">{kb(used)} used of ~{(APPROX_QUOTA_BYTES / 1024 / 1024).toFixed(0)} MB ({pct.toFixed(1)}%)</p>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Storage used">
          <div className={nearLimit ? 'h-full bg-rx-red' : 'h-full bg-upsa-blue-700'} style={{ width: `${Math.max(pct, 1)}%` }} />
        </div>
        {nearLimit && (
          <InfoBox tone="red" icon={<AlertTriangle className="h-5 w-5 text-rx-red" />} className="mt-3">
            Storage is nearly full. New prescription uploads may fail. Reset the demo data to free space.
          </InfoBox>
        )}
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-medium text-upsa-blue-700">Breakdown by key</summary>
          <ul className="mt-2 space-y-1 font-mono text-xs">
            {keys.map(({ k, bytes }) => <li key={k} className="flex justify-between gap-4"><span>{k}</span><span>{kb(bytes)}</span></li>)}
          </ul>
        </details>
      </Card>

      <Card as="section" className="p-5">
        <h2 className="mb-1 flex items-center gap-2 text-lg text-upsa-blue-900"><RotateCcw className="h-5 w-5" aria-hidden /> Reset demo data</h2>
        <p className="mb-4 text-sm text-muted">Clears every <code className="rounded bg-bg px-1">group1:*</code> key (orders, bookings, inventory edits, carts, registered customers, login) and reloads the original seed data.</p>
        <Button variant="danger" onClick={() => setConfirm(true)}>Reset demo data</Button>
      </Card>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Reset all demo data?"
        size="sm"
        footer={<><Button variant="secondary" onClick={() => setConfirm(false)}>Cancel</Button><Button variant="danger" onClick={resetDemoData}>Yes, reset</Button></>}
      >
        <p className="text-sm">This can't be undone. You'll be logged out and the page will reload with fresh seed data.</p>
      </Modal>
    </div>
  );
}
