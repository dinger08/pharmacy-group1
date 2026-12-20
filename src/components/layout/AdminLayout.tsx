import clsx from 'clsx';
import { ArrowLeft, CalendarDays, ClipboardCheck, LayoutDashboard, LogOut, Menu, Package, Settings, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router-dom';
import logo from '../../assets/logo-placeholder.svg';
import { useAuthStore, useCurrentUser } from '../../store/authStore';
import { useOrderStore } from '../../store/orderStore';
import { Toaster } from '../ui/Toaster';
import { DisclaimerBar } from './DisclaimerBar';
import { SkipLink } from './RootLayout';

const NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/prescriptions', label: 'Prescriptions', icon: ClipboardCheck, badge: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/inventory', label: 'Inventory', icon: Package },
  { to: '/admin/bookings', label: 'Bookings', icon: CalendarDays },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

function SideNav({ pending }: { pending: number }) {
  return (
    <nav aria-label="Admin" className="space-y-1 p-3">
      {NAV.map(({ to, label, icon: I, end, badge }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            clsx('flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium', isActive ? 'bg-upsa-gold-500 text-upsa-blue-900' : 'text-blue-100 hover:bg-white/10 hover:text-white')
          }
        >
          <I className="h-5 w-5" aria-hidden />
          <span className="flex-1">{label}</span>
          {badge && pending > 0 && (
            <span className="rounded-full bg-rx-red px-2 py-0.5 text-xs font-bold text-white" aria-label={`${pending} pending`}>
              {pending}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

export function AdminLayout() {
  const user = useCurrentUser();
  const logout = useAuthStore((s) => s.logout);
  const pending = useOrderStore((s) => s.orders.filter((o) => o.status === 'PENDING_REVIEW').length);
  const [drawer, setDrawer] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const [prevPath, setPrevPath] = useState(location.pathname);
  if (prevPath !== location.pathname) {
    setPrevPath(location.pathname);
    setDrawer(false);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SkipLink />
      <DisclaimerBar />
      <div className="flex flex-1">
        <aside className="hidden w-64 shrink-0 flex-col bg-upsa-blue-900 lg:flex">
          <Link to="/admin" className="flex items-center gap-2.5 border-b border-white/10 px-5 py-4 text-white">
            <img src={logo} alt="" className="h-9 w-9" />
            <span className="leading-tight">
              <span className="block font-bold">Group 1</span>
              <span className="block text-[11px] uppercase tracking-[0.18em] text-upsa-gold-500">Pharmacist admin</span>
            </span>
          </Link>
          <SideNav pending={pending} />
          <div className="mt-auto p-3">
            <Link to="/" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-blue-100 hover:bg-white/10 hover:text-white">
              <ArrowLeft className="h-4 w-4" aria-hidden /> Back to shop
            </Link>
          </div>
        </aside>

        {drawer && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-black/50" onClick={() => setDrawer(false)} aria-hidden />
            <aside className="absolute inset-y-0 left-0 w-72 bg-upsa-blue-900 shadow-xl" aria-label="Admin menu">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-white">
                <span className="font-bold">Admin menu</span>
                <button type="button" onClick={() => setDrawer(false)} className="rounded-lg p-2 hover:bg-white/10" aria-label="Close menu">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <SideNav pending={pending} />
              <div className="p-3">
                <Link to="/" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-blue-100 hover:bg-white/10">
                  <ArrowLeft className="h-4 w-4" aria-hidden /> Back to shop
                </Link>
              </div>
            </aside>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-200 bg-white px-4 shadow-sm">
            <button type="button" onClick={() => setDrawer(true)} className="rounded-lg p-2 text-upsa-blue-900 hover:bg-slate-100 lg:hidden" aria-label="Open admin menu" aria-expanded={drawer}>
              <Menu className="h-5 w-5" />
            </button>
            <p className="min-w-0 flex-1 truncate text-sm">
              <span className="font-semibold text-upsa-blue-900">{user?.name ?? 'Pharm. Akosua Mensah'}</span>
              <span className="text-muted"> · Pharmacist on duty</span>
            </p>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-upsa-blue-700 hover:bg-upsa-blue-100"
            >
              <LogOut className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">Log out</span>
            </button>
          </header>
          <main id="main" tabIndex={-1} className="flex-1 p-4 outline-none sm:p-6">
            <Outlet />
          </main>
        </div>
      </div>
      <Toaster />
      <ScrollRestoration />
    </div>
  );
}
