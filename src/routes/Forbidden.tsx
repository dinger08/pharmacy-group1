import { ShieldAlert } from 'lucide-react';
import type { Role } from '../types';
import { ButtonLink } from '../components/ui/Button';
import { EmptyState } from '../components/ui/misc';

export function Forbidden({ role }: { role?: Role }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <EmptyState icon={<ShieldAlert className="h-6 w-6" />} title="403: You don't have access to this page" action={<ButtonLink to="/">Back to the shop</ButtonLink>}>
        {role === 'pharmacist'
          ? 'This area is for the pharmacist only. Log in with the pharmacist demo account to see it.'
          : 'This page is for customer accounts. Log in with a customer demo account to see it.'}
      </EmptyState>
    </div>
  );
}
