import { Clock } from 'lucide-react';
import type { PharmacyService } from '../../types';
import { formatGHS } from '../../lib/money';
import { ButtonLink } from '../ui/Button';
import { Icon } from '../ui/Icon';

export function servicePrice(p: number) {
  return p === 0 ? 'Free' : formatGHS(p);
}

export function ServiceCard({ service, compact = false }: { service: PharmacyService; compact?: boolean }) {
  return (
    <article className="flex h-full flex-col rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-upsa-blue-100 p-2.5 text-upsa-blue-700">
          <Icon name={service.icon} className="h-6 w-6" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-upsa-blue-900">{service.name}</h3>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <span className="inline-flex items-center gap-1"><Clock className="h-4 w-4" aria-hidden /> {service.durationMin} min</span>
            <span className={service.pricePesewas === 0 ? 'font-semibold text-otc-green' : 'font-semibold text-ink'}>{servicePrice(service.pricePesewas)}</span>
          </p>
        </div>
      </div>
      {!compact && <p className="mt-3 text-sm text-muted">{service.description}</p>}
      <div className="mt-auto pt-4">
        <ButtonLink to={`/services/book/${service.id}`} variant="accent" size="sm" className="w-full" aria-label={`Book ${service.name}`}>
          Book
        </ButtonLink>
      </div>
    </article>
  );
}
