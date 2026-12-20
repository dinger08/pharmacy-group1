import { Link } from 'react-router-dom';
import { OPENING_HOURS_TEXT, STORE_ADDRESS } from '../../lib/delivery';
import { DISCLAIMER } from './DisclaimerBar';

export function Footer() {
  return (
    <footer className="mt-16 bg-upsa-blue-900 text-blue-100">
      <div className="h-1 bg-upsa-gold-500" aria-hidden />
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div>
          <p className="text-lg font-bold text-white">Group 1 Pharmacy</p>
          <p className="mt-2 text-sm">{STORE_ADDRESS}</p>
        </div>
        <div>
          <p className="font-semibold text-upsa-gold-500">Opening hours</p>
          <ul className="mt-2 space-y-1 text-sm">
            {OPENING_HOURS_TEXT.map((h) => (
              <li key={h}>{h}</li>
            ))}
            <li>Lunch break 13:00–14:00 (no appointments)</li>
          </ul>
        </div>
        <nav aria-label="Footer">
          <p className="font-semibold text-upsa-gold-500">Links</p>
          <ul className="mt-2 space-y-1 text-sm">
            <li><Link className="hover:text-white hover:underline" to="/shop">Shop</Link></li>
            <li><Link className="hover:text-white hover:underline" to="/services">Services</Link></li>
            <li><Link className="hover:text-white hover:underline" to="/about">About</Link></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl space-y-1 px-4 py-4 text-xs">
          <p>© 2026 Group 1 · Academic demo project</p>
          <p>{DISCLAIMER}</p>
        </div>
      </div>
    </footer>
  );
}
