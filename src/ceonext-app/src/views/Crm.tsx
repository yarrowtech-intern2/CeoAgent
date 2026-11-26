import { useLazyData } from "../useLazyData";
import { fetchJSON, type Lead } from "../api";
import { ModuleShell, EmptyState, LoadingState, Tag, TableWrap, th, td, trHover } from "../components/ui";
import { initials } from "../format";

export default function Crm() {
  const { loading, data, error } = useLazyData("crm", () => fetchJSON<Lead[]>("/api/leads"));

  return (
    <ModuleShell title="CRM" sub="Pipeline across every stage.">
      {loading ? (
        <LoadingState />
      ) : error ? (
        <EmptyState message={error} />
      ) : data?.length ? (
        <TableWrap>
          <table className="tw-table w-full border-collapse text-[13px]">
            <thead>
              <tr>
                <th className={th}>Name</th>
                <th className={th}>Company</th>
                <th className={th}>Stage</th>
                <th className={th}>Value</th>
                <th className={th}>Owner</th>
              </tr>
            </thead>
            <tbody>
              {data.map((l) => (
                <tr key={l.id} className={trHover}>
                  <td className={td}>
                    <span className="inline-flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-full bg-accent-soft text-accent text-[11px] font-semibold flex items-center justify-center shrink-0">
                        {initials(l.name)}
                      </span>
                      <span className="font-medium">{l.name}</span>
                    </span>
                  </td>
                  <td className={td}>{l.company || "—"}</td>
                  <td className={td}>
                    <Tag accent>{l.stage}</Tag>
                  </td>
                  <td className={td}>{l.value ? `${l.currency || ""} ${l.value}` : "—"}</td>
                  <td className={`${td} text-text-muted`}>{l.owner || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      ) : (
        <EmptyState message="No leads yet." />
      )}
    </ModuleShell>
  );
}
