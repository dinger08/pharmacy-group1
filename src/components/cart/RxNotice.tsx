import { Info } from 'lucide-react';
import { InfoBox } from '../ui/misc';

export function RxNotice() {
  return (
    <InfoBox tone="blue" icon={<Info className="h-5 w-5" />}>
      Your cart contains prescription-only medicines. You'll need to upload a prescription.
    </InfoBox>
  );
}
