import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { services } from '../../data/seed';
import { ServiceCard } from '../bookings/ServiceCard';

export function ServicesStrip() {
  return (
    <section aria-labelledby="services-heading" className="py-2">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="services-heading" className="text-2xl font-semibold text-upsa-blue-900">Our Pharmacy Services</h2>
          <div className="mt-2 h-1 w-14 rounded bg-upsa-gold-500" aria-hidden />
          <p className="mt-2 text-muted">Book a pharmacist consultation or a quick health check</p>
        </div>
        <Link to="/services" className="inline-flex items-center gap-1 text-sm font-semibold text-upsa-blue-700 hover:underline">
          View all services <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
      <ul className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0" aria-label="Services">
        {services.map((s) => (
          <li key={s.id} className="w-64 shrink-0 snap-start md:w-auto">
            <ServiceCard service={s} compact />
          </li>
        ))}
      </ul>
    </section>
  );
}
