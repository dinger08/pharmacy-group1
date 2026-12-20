import { useState } from 'react';
import { X } from 'lucide-react';

export const DISCLAIMER =
  'Academic demo project. Not a real pharmacy. Do not use for medical decisions. No real payments are processed.';

/** Dismissible for the current session; state is in memory so it reappears on reload. */
export function DisclaimerBar() {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div className="bg-upsa-gold-500 text-upsa-blue-900">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-1.5 text-xs font-medium sm:text-sm">
        <p className="flex-1 text-center">
          <strong>Demo:</strong> {DISCLAIMER}
        </p>
        <button type="button" onClick={() => setOpen(false)} className="rounded p-1 hover:bg-upsa-blue-900/10" aria-label="Hide disclaimer for now">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
