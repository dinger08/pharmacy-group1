import { MembersTable } from '../components/home/MembersTable';
import { ServicesStrip } from '../components/home/ServicesStrip';

/** Home: Header → Services strip → Group 1 Members table → Footer (header/footer come from the layout). */
export default function Home() {
  return (
    <div className="space-y-14">
      <h1 className="sr-only">Group 1 Pharmacy</h1>
      <ServicesStrip />
      <MembersTable />
    </div>
  );
}
