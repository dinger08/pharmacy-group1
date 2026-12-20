import { LogIn, UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import type { User } from '../types';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, InfoBox, PageHeader } from '../components/ui/misc';
import { useAuthStore, useCurrentUser } from '../store/authStore';
import { toast } from '../store/uiStore';

function safeNext(next: string | null, user: User): string {
  if (next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/login')) return next;
  return user.role === 'pharmacist' ? '/admin' : '/';
}

export default function Login() {
  const users = useAuthStore((s) => s.users);
  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);
  const current = useCurrentUser();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const next = params.get('next');
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
  const [error, setError] = useState<string | null>(null);
  const [justLoggedIn, setJustLoggedIn] = useState(false);

  if (current && !justLoggedIn) return <Navigate to={safeNext(next, current)} replace />;

  function quick(u: User) {
    setJustLoggedIn(true);
    login(u.id);
    toast(`Logged in as ${u.name}`, 'success', 2500);
    navigate(safeNext(next, u), { replace: true });
  }

  function onRegister(e: FormEvent) {
    e.preventDefault();
    try {
      setJustLoggedIn(true);
      const u = register(form);
      toast(`Welcome, ${u.name}! Your demo account is ready.`, 'success');
      navigate(safeNext(next, u), { replace: true });
    } catch (err) {
      setJustLoggedIn(false);
      setError((err as Error).message);
    }
  }

  const pharmacist = users.filter((u) => u.role === 'pharmacist');
  const customers = users.filter((u) => u.role === 'customer');

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Log in" subtitle="Demo accounts only. There are no passwords on this site." />
      {next && <InfoBox className="mb-6">Please log in to continue.</InfoBox>}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-1 text-lg text-upsa-blue-900">Quick login</h2>
          <p className="mb-4 text-sm text-muted">Pick a demo account.</p>
          <div className="space-y-4">
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Pharmacist</h3>
              {pharmacist.map((u) => (
                <Button key={u.id} variant="primary" className="w-full justify-start" onClick={() => quick(u)}>
                  <LogIn className="h-4 w-4 shrink-0" aria-hidden />
                  <span className="truncate">{u.name}</span>
                  <span className="ml-auto hidden truncate text-xs font-normal opacity-80 sm:inline">{u.email}</span>
                </Button>
              ))}
            </div>
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Customers</h3>
              <div className="space-y-2">
                {customers.map((u) => (
                  <Button key={u.id} variant="secondary" className="w-full justify-start" onClick={() => quick(u)}>
                    <LogIn className="h-4 w-4 shrink-0" aria-hidden />
                    <span className="truncate">{u.name}</span>
                    <span className="ml-auto hidden truncate text-xs font-normal text-muted sm:inline">{u.email}</span>
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-1 text-lg text-upsa-blue-900">Register as new customer</h2>
          <p className="mb-4 text-sm text-muted">Name, email and phone only. No password needed in this demo.</p>
          <form onSubmit={onRegister} className="space-y-4" noValidate>
            <Input label="Full name" required autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input label="Email" type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input
              label="Phone"
              type="tel"
              required
              autoComplete="tel"
              placeholder="024 123 4567"
              hint="Ghana number, 10 digits starting with 0"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            {error && <p className="text-sm font-medium text-rx-red" role="alert">{error}</p>}
            <Button type="submit" variant="accent" className="w-full">
              <UserPlus className="h-4 w-4" aria-hidden /> Create demo account
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
