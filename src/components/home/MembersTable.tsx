import { members } from '../../data/members';

export function MembersTable() {
  return (
    <section aria-labelledby="members-heading" className="py-2">
      <h2 id="members-heading" className="text-2xl font-semibold text-upsa-blue-900">Group 1 Members</h2>
      <div className="mt-2 h-1 w-14 rounded bg-upsa-gold-500" aria-hidden />
      <div className="mt-5 overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full min-w-[28rem] border-collapse text-left">
          <caption className="sr-only">Group 1 members with their student IDs</caption>
          <thead>
            <tr className="bg-upsa-blue-900 text-white">
              <th scope="col" className="w-16 px-4 py-3 text-sm font-semibold">No.</th>
              <th scope="col" className="px-4 py-3 text-sm font-semibold">Full Name</th>
              <th scope="col" className="px-4 py-3 text-sm font-semibold">Student ID</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m, i) => (
              <tr key={m.studentId} className="border-t border-slate-200 odd:bg-white even:bg-upsa-blue-100/60">
                <td className="px-4 py-3 text-sm tabular-nums text-muted">{i + 1}</td>
                <td className="px-4 py-3 font-medium text-ink">{m.name}</td>
                <td className="px-4 py-3 font-mono text-sm text-ink">{m.studentId}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
