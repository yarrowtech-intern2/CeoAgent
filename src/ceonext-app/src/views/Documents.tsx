import { FileText } from "lucide-react";
import { useLazyData } from "../useLazyData";
import { fetchJSON, type DocumentRecord } from "../api";
import { ModuleShell, EmptyState, LoadingState, TableWrap, th, td, trHover } from "../components/ui";
import { timeAgo } from "../format";

export default function Documents() {
  const { loading, data, error } = useLazyData("documents", () => fetchJSON<DocumentRecord[]>("/api/documents"));

  return (
    <ModuleShell title="Documents" sub="Reports and write-ups agents have produced.">
      {loading ? (
        <LoadingState />
      ) : error ? (
        <EmptyState message={error} />
      ) : data?.length ? (
        <TableWrap>
          <table className="tw-table w-full border-collapse text-[13px]">
            <thead>
              <tr>
                <th className={th}>Title</th>
                <th className={th}>Agent</th>
                <th className={th}>Created</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.id} className={trHover}>
                  <td className={td}>
                    <a href={`/api/documents/${d.id}/download`} target="_blank" rel="noopener" className="inline-flex items-center gap-2 text-accent font-medium">
                      <FileText size={15} strokeWidth={2} />
                      {d.title}
                    </a>
                  </td>
                  <td className={`${td} text-text-muted`}>{d.agentKey}</td>
                  <td className={`${td} text-text-faint`}>{timeAgo(d.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      ) : (
        <EmptyState message="No documents yet." />
      )}
    </ModuleShell>
  );
}
