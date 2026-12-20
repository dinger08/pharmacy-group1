import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { Role } from '../../types';
import { useCurrentUser } from '../../store/authStore';
import { Forbidden } from '../../routes/Forbidden';

/** Logged-out users go to /login?next=…; users with the wrong role see a 403 page. */
export function ProtectedRoute({ role, children }: { role?: Role; children: ReactNode }) {
  const user = useCurrentUser();
  const location = useLocation();
  if (!user) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }
  if (role && user.role !== role) return <Forbidden role={role} />;
  return <>{children}</>;
}
