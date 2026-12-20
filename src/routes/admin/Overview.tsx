import { AlertTriangle, CalendarDays, ClipboardCheck, Hourglass, PackageX, ShoppingBag, TrendingUp, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { OrdersPerDayChart, RevenueByCategoryChart, RevenuePerDayChart, TopMedicinesChart } from '../../components/admin/Charts';
import { KpiCard } from '../../components/admin/KpiCard';
import { Card, PageHeader } from '../../components/ui/misc';
import { formatGHS } from '../../lib/money';
import { computeKpis, dailySeries, revenueByCategory, topMedicines } from '../../lib/stats';
import { stockAlerts } from '../../lib/stock';
import { useBookingStore } from '../../store/bookingStore';
import { useCatalogueStore } from '../../store/catalogueStore';
import { useOrderStore } from '../../store/orderStore';

export default function Overview() {
  const orders = useOrderStore((s) => s.orders);
  const bookings = useBookingStore((s) => s.bookings);
  const medicines = useCatalogueStore((s) => s.medicines);
  const categories = useCatalogueStore((s) => s.categories);
  const [now] = useState(() => new Date());

  const kpis = useMemo(() => computeKpis(orders, bookings, medicines, now), [orders, bookings, medicines, now]);
  const alerts = useMemo(() => stockAlerts(medicines, now), [medicines, now]);
  const series = useMemo(() => dailySeries(orders, now), [orders, now]);
  const byCat = useMemo(() => revenueByCategory(orders, medicines, categories), [orders, medicines, categories]);
  const top = useMemo(() => topMedicines(orders), [orders]);

  const alertRows = [
    { key: 'out', label: 'Out of stock', items: alerts.outOfStock, tone: 'text-rx-red', icon: PackageX },
    { key: 'low', label: 'Low stock', items: alerts.lowStock, tone: 'text-warn-amber', icon: AlertTriangle },
    { key: 'expiring', label: 'Expiring within 90 days', items: alerts.expiringSoon, tone: 'text-warn-amber', icon: Hourglass },
    { key: 'expired', label: 'Expired (hidden from shop)', items: alerts.expired, tone: 'text-rx-red', icon: AlertTriangle },
  ];

  return (
    <div>
      <PageHeader title="Overview" subtitle="Today at Group 1 Pharmacy (demo data)." />
      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <KpiCard label="Today's orders" value={kpis.todaysOrders} icon={ShoppingBag} to="/admin/orders" />
        <KpiCard label="Pending Rx reviews" value={kpis.pendingRx} icon={ClipboardCheck} to="/admin/prescriptions" tone={kpis.pendingRx ? 'gold' : 'blue'} />
        <KpiCard label="Revenue this week (paid)" value={formatGHS(kpis.revenueThisWeekPesewas)} icon={Wallet} />
        <KpiCard label="Today's bookings" value={kpis.todaysBookings} icon={CalendarDays} to="/admin/bookings" />
        <KpiCard label="Low-stock items" value={kpis.lowStock} icon={TrendingUp} to="/admin/inventory?filter=low" tone={kpis.lowStock ? 'amber' : 'blue'} />
        <KpiCard label="Expiring ≤ 90 days" value={kpis.expiringSoon} icon={Hourglass} to="/admin/inventory?filter=expiring" tone={kpis.expiringSoon ? 'amber' : 'blue'} />
      </div>

      <Card as="section" className="mt-6 p-4">
        <h2 className="mb-3 text-lg text-upsa-blue-900">Stock alerts</h2>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {alertRows.map(({ key, label, items, tone, icon: I }) => (
            <li key={key}>
              <Link to={`/admin/inventory?filter=${key}`} className="block h-full rounded-xl bg-bg p-3 hover:ring-1 hover:ring-upsa-blue-700">
                <p className={`flex items-center gap-2 text-sm font-semibold ${items.length ? tone : 'text-muted'}`}>
                  <I className="h-4 w-4" aria-hidden /> {label}: {items.length}
                </p>
                <p className="mt-1 line-clamp-2 text-xs text-muted">{items.length ? items.map((m) => `${m.brandName} ${m.strength}`).join(', ') : 'Nothing to action.'}</p>
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <OrdersPerDayChart data={series} />
        <RevenuePerDayChart data={series} />
        <RevenueByCategoryChart data={byCat} />
        <TopMedicinesChart data={top} />
      </div>
    </div>
  );
}
