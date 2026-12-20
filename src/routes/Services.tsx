import { ServiceCard } from '../components/bookings/ServiceCard';
import { PageHeader } from '../components/ui/misc';
import { services } from '../data/seed';
import { OPENING_HOURS_TEXT } from '../lib/delivery';

export default function Services() {
  const groups = [
    { kind: 'consultation', title: 'Consultations', desc: 'Talk to a pharmacist in store or by phone.' },
    { kind: 'health-check', title: 'Health Checks', desc: 'Quick checks done in store.' },
  ] as const;
  return (
    <div>
      <PageHeader title="Pharmacy services" subtitle={`Book online. Appointments run ${OPENING_HOURS_TEXT.join(', ')} (not 13:00–14:00).`} />
      <div className="space-y-10">
        {groups.map((g) => (
          <section key={g.kind} aria-labelledby={`grp-${g.kind}`}>
            <h2 id={`grp-${g.kind}`} className="text-xl text-upsa-blue-900">{g.title}</h2>
            <p className="mb-4 text-sm text-muted">{g.desc}</p>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {services.filter((s) => s.kind === g.kind).map((s) => (
                <li key={s.id}>
                  <ServiceCard service={s} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
