import { useState, type ReactNode } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { CategoryRevenue, DayPoint, TopMedicine } from '../../lib/stats';
import { formatGHS } from '../../lib/money';
import { Card } from '../ui/misc';

const BLUE = '#123A8C';
const GRID = '#E5E9F2';
const AXIS = { fontSize: 12, fill: '#5B6475' };

const cedisTick = (p: number) => `GH₵${Math.round(p / 100)}`;

function TooltipBox({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-lg bg-white px-3 py-2 text-sm shadow-lg ring-1 ring-slate-200">
      <p className="text-xs text-muted">{title}</p>
      <p className="font-semibold text-ink">{value}</p>
    </div>
  );
}

interface ChartCardProps {
  title: string;
  empty: boolean;
  children: ReactNode;
  table: { head: [string, string]; rows: [string, string][] };
}

/** Chart card with an empty state and a "view as table" toggle (accessible alternative). */
function ChartCard({ title, empty, children, table }: ChartCardProps) {
  const [asTable, setAsTable] = useState(false);
  return (
    <Card as="section" className="p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="font-semibold text-upsa-blue-900">{title}</h3>
        {!empty && (
          <button type="button" onClick={() => setAsTable((t) => !t)} className="text-xs font-semibold text-upsa-blue-700 hover:underline" aria-pressed={asTable}>
            {asTable ? 'Show chart' : 'Show table'}
          </button>
        )}
      </div>
      {empty ? (
        <p className="flex h-56 items-center justify-center rounded-lg bg-bg text-sm text-muted">No data yet for this chart.</p>
      ) : asTable ? (
        <div className="max-h-64 overflow-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">{title}</caption>
            <thead className="sticky top-0 bg-white text-left text-xs text-muted">
              <tr><th scope="col" className="py-1">{table.head[0]}</th><th scope="col" className="py-1 text-right">{table.head[1]}</th></tr>
            </thead>
            <tbody>
              {table.rows.map(([a, b]) => (
                <tr key={a} className="border-t border-slate-100"><td className="py-1">{a}</td><td className="py-1 text-right tabular-nums">{b}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-56" role="img" aria-label={`${title} chart. Use "Show table" for the values.`}>{children}</div>
      )}
    </Card>
  );
}

export function OrdersPerDayChart({ data }: { data: DayPoint[] }) {
  return (
    <ChartCard title="Orders per day (last 14 days)" empty={data.every((d) => d.orders === 0)} table={{ head: ['Day', 'Orders'], rows: data.map((d) => [d.label, String(d.orders)]) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={{ stroke: GRID }} interval="preserveStartEnd" minTickGap={12} />
          <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
          <Tooltip cursor={{ fill: 'rgba(18,58,140,0.06)' }} content={({ active, payload }) => (active && payload?.[0] ? <TooltipBox title={String(payload[0].payload.label)} value={`${payload[0].value} orders`} /> : null)} />
          <Bar isAnimationActive={false} dataKey="orders" fill={BLUE} radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function RevenuePerDayChart({ data }: { data: DayPoint[] }) {
  return (
    <ChartCard title="Revenue per day, paid orders (last 14 days)" empty={data.every((d) => d.revenuePesewas === 0)} table={{ head: ['Day', 'Revenue'], rows: data.map((d) => [d.label, formatGHS(d.revenuePesewas)]) }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: -4, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={{ stroke: GRID }} interval="preserveStartEnd" minTickGap={12} />
          <YAxis tickFormatter={cedisTick} tick={AXIS} tickLine={false} axisLine={false} width={64} />
          <Tooltip cursor={{ stroke: '#94A3B8', strokeDasharray: '3 3' }} content={({ active, payload }) => (active && payload?.[0] ? <TooltipBox title={String(payload[0].payload.label)} value={formatGHS(Number(payload[0].value))} /> : null)} />
          <Line isAnimationActive={false} type="monotone" dataKey="revenuePesewas" stroke={BLUE} strokeWidth={2} dot={{ r: 4, fill: BLUE, stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function RevenueByCategoryChart({ data }: { data: CategoryRevenue[] }) {
  const short = data.map((d) => ({ ...d, short: d.name.split(':')[0].replace(' & Anti-infectives', '') }));
  return (
    <ChartCard title="Revenue by category (paid)" empty={data.length === 0} table={{ head: ['Category', 'Revenue'], rows: data.map((d) => [d.name, formatGHS(d.revenuePesewas)]) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={short} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={GRID} horizontal={false} />
          <XAxis type="number" tickFormatter={cedisTick} tick={AXIS} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey="short" width={110} tick={AXIS} tickLine={false} axisLine={false} />
          <Tooltip cursor={{ fill: 'rgba(18,58,140,0.06)' }} content={({ active, payload }) => (active && payload?.[0] ? <TooltipBox title={String(payload[0].payload.name)} value={formatGHS(Number(payload[0].value))} /> : null)} />
          <Bar isAnimationActive={false} dataKey="revenuePesewas" fill={BLUE} radius={[0, 4, 4, 0]} maxBarSize={20} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function TopMedicinesChart({ data }: { data: TopMedicine[] }) {
  return (
    <ChartCard title="Top 5 medicines by units sold" empty={data.length === 0} table={{ head: ['Medicine', 'Units'], rows: data.map((d) => [d.name, String(d.units)]) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={GRID} horizontal={false} />
          <XAxis type="number" allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey="name" width={130} tick={AXIS} tickLine={false} axisLine={false} />
          <Tooltip cursor={{ fill: 'rgba(18,58,140,0.06)' }} content={({ active, payload }) => (active && payload?.[0] ? <TooltipBox title={String(payload[0].payload.name)} value={`${payload[0].value} units`} /> : null)} />
          <Bar isAnimationActive={false} dataKey="units" fill={BLUE} radius={[0, 4, 4, 0]} maxBarSize={20} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
