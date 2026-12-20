import { SearchX } from 'lucide-react';
import { ButtonLink } from '../components/ui/Button';
import { EmptyState } from '../components/ui/misc';

export default function NotFound() {
  return (
    <EmptyState icon={<SearchX className="h-6 w-6" />} title="Page not found" action={<ButtonLink to="/">Go to the home page</ButtonLink>}>
      The page you're looking for doesn't exist or has moved. Error 404.
    </EmptyState>
  );
}
