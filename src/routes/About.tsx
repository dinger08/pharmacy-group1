import { Clock, Mail, MapPin, Phone, TriangleAlert } from 'lucide-react';
import { DISCLAIMER } from '../components/layout/DisclaimerBar';
import { Card, InfoBox, PageHeader } from '../components/ui/misc';
import { OPENING_HOURS_TEXT, STORE_ADDRESS } from '../lib/delivery';

export default function About() {
  return (
    <div className="max-w-4xl">
      <PageHeader title="About Group 1 Pharmacy" subtitle="A course project by Group 1." />
      <InfoBox tone="red" icon={<TriangleAlert className="h-5 w-5 text-rx-red" />} className="mb-6">
        <p className="font-semibold">Disclaimer</p>
        <p>{DISCLAIMER}</p>
        <p className="mt-1">Medicine information on this site is for demonstration only. Always follow your pharmacist's or doctor's advice.</p>
      </InfoBox>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 text-lg text-upsa-blue-900">What this demo shows</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
            <li>Browsing and searching medicines by brand, generic name or symptom</li>
            <li>Prescription upload and pharmacist review for Rx medicines</li>
            <li>Delivery across Accra zones or free in-store pickup</li>
            <li>Simulated Mobile Money, card and cash payments</li>
            <li>Booking consultations and health checks</li>
            <li>A pharmacist dashboard for orders, stock and bookings</li>
          </ul>
          <p className="mt-3 text-sm text-muted">All data lives in your browser (localStorage). Nothing is sent to a server.</p>
        </Card>
        <Card className="space-y-4 p-5">
          <h2 className="text-lg text-upsa-blue-900">Visit or contact (demo)</h2>
          <p className="flex gap-2 text-sm"><MapPin className="h-5 w-5 shrink-0 text-upsa-blue-700" aria-hidden /> {STORE_ADDRESS}</p>
          <div className="flex gap-2 text-sm">
            <Clock className="h-5 w-5 shrink-0 text-upsa-blue-700" aria-hidden />
            <div>
              {OPENING_HOURS_TEXT.map((h) => <p key={h}>{h}</p>)}
              <p className="text-muted">Lunch 13:00–14:00</p>
            </div>
          </div>
          <p className="flex gap-2 text-sm"><Phone className="h-5 w-5 shrink-0 text-upsa-blue-700" aria-hidden /> 030 000 0000 (demo number)</p>
          <p className="flex gap-2 text-sm"><Mail className="h-5 w-5 shrink-0 text-upsa-blue-700" aria-hidden /> hello@group1.demo (not monitored)</p>
        </Card>
      </div>
    </div>
  );
}
