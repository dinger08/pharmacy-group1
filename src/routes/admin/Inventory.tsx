import clsx from 'clsx';
import { Eye, EyeOff, Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Medicine } from '../../types';
import { InventoryForm } from '../../components/admin/InventoryForm';
import { Badge, RxBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, PageHeader, TableWrap, td, th } from '../../components/ui/misc';
import { formatDate } from '../../lib/dates';
import { formatGHS } from '../../lib/money';
import { normalize } from '../../lib/search';
import { daysUntilExpiry, isExpired, isExpiringSoon, isLowStock, isOutOfStock } from '../../lib/stock';
import { useCatalogueStore } from '../../store/catalogueStore';
import { useOrderStore } from '../../store/orderStore';
import { toast } from '../../store/uiStore';

type Quick = 'low' | 'out' | 'expiring' | 'expired' | 'hidden';
const QUICK: Record<Quick, { label: string; test: (m: Medicine, now: Date) => boolean }> = {
  low: { label: 'Low stock', test: (m) => isLowStock(m) },
  out: { label: 'Out of stock', test: (m) => isOutOfStock(m) },
  expiring: { label: 'Expiring ≤ 90 days', test: (m, now) => isExpiringSoon(m, now) },
  expired: { label: 'Expired', test: (m, now) => isExpired(m, now) },
  hidden: { label: 'Hidden', test: (m) => !m.active },
};

export default function Inventory() {
  const { medicines, categories, upsertMedicine, setActive, restock, deleteMedicine } = useCatalogueStore();
  const orders = useOrderStore((s) => s.orders);
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [editing, setEditing] = useState<Medicine | 'new' | null>(null);
  const [restocking, setRestocking] = useState<Medicine | null>(null);
  const [restockQty, setRestockQty] = useState('10');
  const [deleting, setDeleting] = useState<Medicine | null>(null);
  const [now] = useState(() => new Date());

  const quickParam = params.get('filter');
  const quick = quickParam && quickParam in QUICK ? (quickParam as Quick) : null;
  const ordered = useMemo(() => new Set(orders.flatMap((o) => o.lines.map((l) => l.medicineId))), [orders]);

  const rows = useMemo(() => {
    const n = normalize(q);
    return medicines
      .filter((m) => !cat || m.categoryId === cat)
      .filter((m) => !quick || QUICK[quick].test(m, now))
      .filter((m) => !n || normalize(`${m.brandName} ${m.genericName} ${m.id}`).includes(n))
      .sort((a, b) => a.brandName.localeCompare(b.brandName));
  }, [medicines, cat, quick, q, now]);

  function setQuick(k: Quick | null) {
    const next = new URLSearchParams(params);
    if (k) next.set('filter', k);
    else next.delete('filter');
    setParams(next, { replace: true });
  }

  function save(m: Medicine) {
    const isNew = editing === 'new';
    upsertMedicine(m);
    setEditing(null);
    toast(`${m.brandName} ${m.strength} ${isNew ? 'added' : 'saved'}.`, 'success');
  }

  function doRestock() {
    const n = Number(restockQty);
    if (!restocking || !Number.isInteger(n) || n <= 0) return;
    restock(restocking.id, n);
    toast(`Added ${n} to ${restocking.brandName} stock.`, 'success');
    setRestocking(null);
  }

  return (
    <div>
      <PageHeader
        title="Inventory"
        subtitle={`${rows.length} of ${medicines.length} medicines`}
        actions={<Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" aria-hidden /> Add medicine</Button>}
      />

      <div className="mb-3 grid gap-3 sm:grid-cols-2 lg:max-w-2xl">
        <Input label="Search" type="search" placeholder="Brand, generic or ID" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select label="Category" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </div>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Quick filters">
        <button type="button" aria-pressed={!quick} onClick={() => setQuick(null)} className={clsx('rounded-full px-3 py-1 text-sm font-semibold', !quick ? 'bg-upsa-blue-900 text-white' : 'bg-white ring-1 ring-slate-200 hover:bg-upsa-blue-100')}>All</button>
        {(Object.keys(QUICK) as Quick[]).map((k) => (
          <button key={k} type="button" aria-pressed={quick === k} onClick={() => setQuick(quick === k ? null : k)} className={clsx('rounded-full px-3 py-1 text-sm font-semibold', quick === k ? 'bg-upsa-blue-900 text-white' : 'bg-white ring-1 ring-slate-200 hover:bg-upsa-blue-100')}>
            {QUICK[k].label} ({medicines.filter((m) => QUICK[k].test(m, now)).length})
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={<Package className="h-6 w-6" />} title="No medicines match">Try a different search or filter.</EmptyState>
      ) : (
        <TableWrap>
          <table className="w-full min-w-[60rem]">
            <caption className="sr-only">Inventory. Amber rows are low stock; red rows are out of stock or expired.</caption>
            <thead className="bg-upsa-blue-900 text-white">
              <tr>
                <th scope="col" className={th}>Medicine</th>
                <th scope="col" className={th}>Category</th>
                <th scope="col" className={`${th} text-right`}>Price</th>
                <th scope="col" className={`${th} text-right`}>Stock</th>
                <th scope="col" className={th}>Expiry</th>
                <th scope="col" className={th}>Status</th>
                <th scope="col" className={`${th} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((m) => {
                const expired = isExpired(m, now);
                const out = isOutOfStock(m);
                const low = isLowStock(m);
                const soon = isExpiringSoon(m, now);
                return (
                  <tr key={m.id} className={clsx(expired || out ? 'bg-red-50' : low ? 'bg-amber-50' : undefined, !m.active && 'opacity-70')}>
                    <td className={td}>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{m.brandName} {m.strength}</span>
                        <RxBadge rx={m.requiresPrescription} />
                      </div>
                      <p className="text-xs text-muted">{m.genericName} · {m.packSize}</p>
                    </td>
                    <td className={`${td} text-xs`}>{categories.find((c) => c.id === m.categoryId)?.name}</td>
                    <td className={`${td} text-right tabular-nums`}>{formatGHS(m.pricePesewas)}</td>
                    <td className={`${td} text-right font-semibold tabular-nums ${out ? 'text-rx-red' : low ? 'text-warn-amber' : ''}`}>
                      {m.stock}
                      <span className="block text-xs font-normal text-muted">min {m.lowStockThreshold}</span>
                    </td>
                    <td className={`${td} whitespace-nowrap ${expired ? 'font-semibold text-rx-red' : soon ? 'font-semibold text-warn-amber' : ''}`}>
                      {formatDate(`${m.expiryDate.slice(0, 10)}T12:00:00Z`)}
                      {(expired || soon) && <span className="block text-xs">{expired ? 'Expired' : `${daysUntilExpiry(m, now)} days left`}</span>}
                    </td>
                    <td className={td}>
                      <div className="flex flex-wrap gap-1">
                        {!m.active && <Badge tone="grey">Hidden</Badge>}
                        {expired && <Badge tone="red">Expired</Badge>}
                        {out && <Badge tone="red">Out</Badge>}
                        {low && <Badge tone="amber">Low</Badge>}
                        {soon && <Badge tone="amber">Expiring</Badge>}
                        {m.active && !expired && !out && !low && !soon && <Badge tone="green">OK</Badge>}
                      </div>
                    </td>
                    <td className={`${td} text-right`}>
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="secondary" onClick={() => { setRestockQty('10'); setRestocking(m); }} aria-label={`Restock ${m.brandName}`}>+ Restock</Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditing(m)} aria-label={`Edit ${m.brandName}`}><Pencil className="h-4 w-4" /></Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => { setActive(m.id, !m.active); toast(`${m.brandName} ${m.active ? 'hidden from' : 'shown in'} the shop.`, 'info', 2500); }}
                          aria-label={m.active ? `Hide ${m.brandName}` : `Show ${m.brandName}`}
                          title={m.active ? 'Hide from shop' : 'Show in shop'}
                        >
                          {m.active ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                        {!ordered.has(m.id) && (
                          <Button size="sm" variant="ghost" className="text-rx-red hover:bg-red-50" onClick={() => setDeleting(m)} aria-label={`Delete ${m.brandName}`} title="Delete (never ordered)">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableWrap>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add medicine' : `Edit ${editing?.brandName ?? ''}`} size="lg">
        {editing !== null && (
          <InventoryForm initial={editing === 'new' ? undefined : editing} categories={categories} medicines={medicines} onSave={save} onCancel={() => setEditing(null)} />
        )}
      </Modal>

      <Modal
        open={!!restocking}
        onClose={() => setRestocking(null)}
        title={`Restock ${restocking?.brandName ?? ''}`}
        size="sm"
        footer={<><Button variant="secondary" onClick={() => setRestocking(null)}>Cancel</Button><Button onClick={doRestock} disabled={!/^[1-9]\d*$/.test(restockQty)}>Add stock</Button></>}
      >
        <form onSubmit={(e) => { e.preventDefault(); doRestock(); }}>
          <Input label="Quantity to add" type="number" min={1} step={1} inputMode="numeric" value={restockQty} onChange={(e) => setRestockQty(e.target.value)} hint={`Current stock: ${restocking?.stock ?? 0}`} data-autofocus />
        </form>
      </Modal>

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete medicine?"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="danger" onClick={() => { if (deleting) { deleteMedicine(deleting.id); toast(`${deleting.brandName} deleted.`, 'success'); } setDeleting(null); }}>Delete</Button>
          </>
        }
      >
        <p className="text-sm">{deleting?.brandName} {deleting?.strength} has never been ordered, so it can be deleted permanently. To keep it but stop selling it, hide it instead.</p>
      </Modal>
    </div>
  );
}
