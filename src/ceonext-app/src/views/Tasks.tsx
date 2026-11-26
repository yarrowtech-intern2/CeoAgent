import { useAppData } from "../AppData";
import { ModuleShell, EmptyState, TableWrap, th, td, trHover } from "../components/ui";
import { timeAgo } from "../format";

export default function Tasks({ onOpenRun }: { onOpenRun: (id: string) => void }) {
  const { runs } = useAppData();

  return (
    <ModuleShell title="Tasks" sub="Every run across all agents.">
      {runs.length ? (
        <TableWrap>
          <table className="tw-table w-full border-collapse text-[13px] table-fixed">
            <thead>
              <tr>
                <th className={`${th} w-[46%]`}>Goal</th>
                <th className={`${th} w-[18%]`}>Agent</th>
                <th className={`${th} w-[18%]`}>Status</th>
                <th className={`${th} w-[18%]`}>Started</th>
              </tr>
            </thead>
            <tbody>
              {runs.map((r) => (
                <tr key={r.id} className={`cursor-pointer ${trHover}`} onClick={() => onOpenRun(r.id)}>
                  <td className={`${td} whitespace-normal break-words font-medium`}>{r.goal}</td>
                  <td className={`${td} truncate`}>{r.agentKey}</td>
                  <td className={td}>
                    <span className={`status-pill ${r.status}`}>{r.status}</span>
                  </td>
                  <td className={`${td} text-text-faint`}>{timeAgo(r.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      ) : (
        <EmptyState message="No tasks yet." />
      )}
    </ModuleShell>
  );
}
