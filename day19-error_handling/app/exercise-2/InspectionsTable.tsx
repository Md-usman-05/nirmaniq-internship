import { getRecentInspections } from "./mock-api";
import { Skeleton } from "@/components/ui/skeleton";

const STATUS_STYLES = {
  Approved: "bg-emerald-100 text-emerald-800",
  Pending: "bg-slate-100 text-slate-700",
  Flagged: "bg-red-100 text-red-800",
};

export async function InspectionsTable() {
  const rows = await getRecentInspections();

  return (
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="border-b px-6 py-4">
        <h3 className="text-base font-semibold leading-6">Recent Floor Inspections</h3>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-6 py-3 font-medium">ID</th>
              <th className="px-6 py-3 font-medium">Tower</th>
              <th className="px-6 py-3 font-medium">Floor</th>
              <th className="px-6 py-3 font-medium">Inspector</th>
              <th className="px-6 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((row) => (
              <tr key={row.id} className="h-[52px]">
                <td className="px-6 py-3 font-mono text-xs text-muted-foreground">{row.id}</td>
                <td className="px-6 py-3 font-medium">{row.tower}</td>
                <td className="px-6 py-3 text-muted-foreground">{row.floor}</td>
                <td className="px-6 py-3 text-muted-foreground">{row.inspector}</td>
                <td className="px-6 py-3">
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[row.status]}`}
                  >
                    {row.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function InspectionsTableSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <section
      role="status"
      aria-busy="true"
      aria-label="Loading recent floor inspections"
      className="overflow-hidden rounded-xl border bg-card shadow-sm"
    >
      <div className="border-b px-6 py-4">
        <h3 className="text-base font-semibold leading-6">Recent Floor Inspections</h3>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-6 py-3 font-medium">ID</th>
              <th className="px-6 py-3 font-medium">Tower</th>
              <th className="px-6 py-3 font-medium">Floor</th>
              <th className="px-6 py-3 font-medium">Inspector</th>
              <th className="px-6 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {Array.from({ length: rows }).map((_, idx) => (
              <tr key={idx} className="h-[52px]">
                <td className="px-6 py-3">
                  <Skeleton className="h-4 w-16 motion-reduce:animate-none" />
                </td>
                <td className="px-6 py-3">
                  <Skeleton className="h-4 w-28 motion-reduce:animate-none" />
                </td>
                <td className="px-6 py-3">
                  <Skeleton className="h-4 w-16 motion-reduce:animate-none" />
                </td>
                <td className="px-6 py-3">
                  <Skeleton className="h-4 w-24 motion-reduce:animate-none" />
                </td>
                <td className="px-6 py-3">
                  <Skeleton className="h-5 w-20 rounded-full motion-reduce:animate-none" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <span className="sr-only">Loading recent floor inspections...</span>
    </section>
  );
}