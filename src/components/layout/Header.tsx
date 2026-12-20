import clsx from 'clsx';
import { LayoutDashboard, LogIn, LogOut, Menu, Search, ShoppingCart, User as UserIcon, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import logo from '../../assets/logo-placeholder.svg';
import { cartCount } from '../../lib/cart';
import { useAuthStore, useCurrentUser } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';

function SearchBar({ className, id }: { className?: string; id: string }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const location = useLocation();
  const urlQ = location.pathname === '/shop' ? params.get('q') ?? '' : '';
  const [q, setQ] = useState(urlQ);
  const [prevUrlQ, setPrevUrlQ] = useState(urlQ);
  if (urlQ !== prevUrlQ) {
    setPrevUrlQ(urlQ);
    setQ(urlQ);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const next = new URLSearchParams(location.pathname === '/shop' ? params : undefined);
    if (q.trim()) next.set('q', q.trim());
    else next.delete('q');
    navigate(`/shop?${next.toString()}`);
  }
  return (
    <form role="search" onSubmit={submit} className={clsx('relative', className)}>
      <label htmlFor={id} className="sr-only">Search medicines by name or symptom</label>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
      <input
        id={id}
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Medicine or symptom"
        className="w-full rounded-full border border-slate-300 bg-white py-2 pl-9 pr-24 text-base text-ink placeholder:text-slate-400 focus:border-upsa-blue-700"
      />
      <button type="submit" className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full bg-upsa-blue-700 px-4 py-1.5 text-sm font-semibold text-white hover:bg-upsa-blue-900">
        Search
      </button>
    </form>
  );
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  clsx('rounded-lg px-3 py-2 text-sm font-medium transition-colors', isActive ? 'bg-white/15 text-white' : 'text-blue-100 hover:bg-white/10 hover:text-white');

export function Header() {
  const user = useCurrentUser();
  const logout = useAuthStore((s) => s.logout);
  const count = useCartStore((s) => cartCount(s.items));
  const [menuOpen, setMenuOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const userRef = useRef<HTMLDivElement>(null);

  const [prevPath, setPrevPath] = useState(location.pathname);
  if (prevPath !== location.pathname) {
    setPrevPath(location.pathname);
    setMenuOpen(false);
    setUserOpen(false);
  }

  useEffect(() => {
    if (!userOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (!userRef.current?.contains(e.target as Node)) setUserOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setUserOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [userOpen]);

  const links = [
    { to: '/shop', label: 'Shop' },
    { to: '/services', label: 'Services' },
    { to: '/orders', label: 'My Orders' },
    { to: '/bookings', label: 'My Bookings' },
  ];

  function doLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-40 bg-upsa-blue-900 text-white shadow-md">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex h-16 items-center gap-3">
          <button type="button" className="rounded-lg p-2 hover:bg-white/10 lg:hidden" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} aria-controls="mobile-nav" aria-label={menuOpen ? 'Close menu' : 'Open menu'}>
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
          <Link to="/" className="flex items-center gap-2.5 rounded-lg" aria-label="Group 1 Pharmacy home">
            {/* Logo slot: replace src/assets/logo-placeholder.svg with an approved logo. */}
            <img src={logo} alt="" className="h-10 w-10" width={40} height={40} />
            <span className="leading-tight">
              <span className="block text-lg font-bold tracking-tight">Group 1</span>
              <span className="block text-[11px] font-medium uppercase tracking-[0.18em] text-upsa-gold-500">Pharmacy</span>
            </span>
          </Link>

          <SearchBar id="header-search" className="mx-4 hidden max-w-md flex-1 md:block" />

          <nav aria-label="Main" className="ml-auto hidden items-center gap-1 lg:flex">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={linkClass}>
                {l.label}
              </NavLink>
            ))}
            {user?.role === 'pharmacist' && (
              <NavLink to="/admin" className={linkClass}>
                Dashboard
              </NavLink>
            )}
          </nav>

          <div className="ml-auto flex items-center gap-1 lg:ml-2">
            <Link to="/cart" className="relative rounded-lg p-2 hover:bg-white/10" aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}>
              <ShoppingCart className="h-6 w-6" />
              {count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-upsa-gold-500 px-1 text-xs font-bold text-upsa-blue-900">
                  {count > 99 ? '99+' : count}
                </span>
              )}
            </Link>
            {user ? (
              <div className="relative" ref={userRef}>
                <button type="button" onClick={() => setUserOpen((o) => !o)} className="flex items-center gap-2 rounded-lg p-2 hover:bg-white/10" aria-expanded={userOpen} aria-haspopup="menu">
                  <UserIcon className="h-6 w-6" aria-hidden />
                  <span className="hidden max-w-32 truncate text-sm font-medium sm:inline">{user.name.split(' ').slice(0, 2).join(' ')}</span>
                  <span className="sr-only">Account menu</span>
                </button>
                {userOpen && (
                  <div role="menu" className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl bg-white text-ink shadow-xl ring-1 ring-slate-200">
                    <div className="border-b border-slate-100 px-4 py-3">
                      <p className="truncate font-semibold">{user.name}</p>
                      <p className="truncate text-xs text-muted">{user.email}</p>
                      <p className="mt-1 inline-block rounded-full bg-upsa-blue-100 px-2 py-0.5 text-xs font-semibold capitalize text-upsa-blue-900">{user.role}</p>
                    </div>
                    {user.role === 'pharmacist' && (
                      <Link role="menuitem" to="/admin" className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-upsa-blue-100">
                        <LayoutDashboard className="h-4 w-4" aria-hidden /> Admin dashboard
                      </Link>
                    )}
                    <button role="menuitem" type="button" onClick={doLogout} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm hover:bg-upsa-blue-100">
                      <LogOut className="h-4 w-4" aria-hidden /> Log out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} className="flex items-center gap-1.5 rounded-lg bg-upsa-gold-500 px-3 py-2 text-sm font-semibold text-upsa-blue-900 hover:brightness-95">
                <LogIn className="h-4 w-4" aria-hidden /> <span>Log in</span>
              </Link>
            )}
          </div>
        </div>
        <SearchBar id="header-search-mobile" className="pb-3 md:hidden" />
      </div>

      {menuOpen && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-white/10 bg-upsa-blue-900 lg:hidden">
          <ul className="mx-auto max-w-7xl space-y-1 px-4 py-3">
            {links.map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} className={({ isActive }) => clsx(linkClass({ isActive }), 'block text-base')}>
                  {l.label}
                </NavLink>
              </li>
            ))}
            <li>
              <NavLink to="/about" className={({ isActive }) => clsx(linkClass({ isActive }), 'block text-base')}>
                About
              </NavLink>
            </li>
            {user?.role === 'pharmacist' && (
              <li>
                <NavLink to="/admin" className={({ isActive }) => clsx(linkClass({ isActive }), 'block text-base')}>
                  Dashboard
                </NavLink>
              </li>
            )}
          </ul>
        </nav>
      )}
    </header>
  );
}
