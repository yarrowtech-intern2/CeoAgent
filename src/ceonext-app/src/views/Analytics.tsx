import { useRef, useState } from "react";
import { AlertCircle } from "lucide-react";
import { useLazyData } from "../useLazyData";
import { fetchJSON, type AnalyticsData } from "../api";
import { ModuleShell, EmptyState, LoadingState } from "../components/ui";
import { timeAgo } from "../format";

// Chart ink comes from the app's own existing, already-reused semantic
// tokens — --success/--danger/--accent-a are the exact same colors the
// status pills and StatusDot use everywhere else in ceonext, not a new
// palette invented for this page. Read as CSS custom properties at paint
// time so both light/dark and the live theme toggle apply automatically.

function formatMoney(n: number): string {
  return `$${n.toFixed(2)}`;
}

function formatDay(dateStr: string): string {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** KPI hero: total runs + a part-to-whole stacked bar of outcomes (success /
 * error / running), the one chart form that actually fits "3 categories that
 * sum to the total" — not 3 separate disconnected stat tiles. */
function OutcomesCard({ totals }: { totals: AnalyticsData["totals"] }) {
  const { totalRuns, successRuns, errorRuns, runningRuns } = totals;
  const segments = [
    { label: "Successful", value: successRuns, color: "var(--success)" },
    { label: "Errors", value: errorRuns, color: "var(--danger)" },
    { label: "Running now", value: runningRuns, color: "var(--accent-a)" },
  ];
  const denom = Math.max(totalRuns, 1);

  return (
    <div className="bg-panel shadow-[var(--shadow-float)] rounded-lg p-5">
      <div className="text-[12px] text-text-faint uppercase tracking-wide font-semibold mb-1">Total runs</div>
      <div className="text-[34px] font-semibold leading-none mb-4">{totalRuns.toLocaleString()}</div>
      <div className="outcome-bar" role="img" aria-label={segments.map((s) => `${s.label}: ${s.value}`).join(", ")}>
        {segments.map((s) => (
          <span
            key={s.label}
            className="outcome-bar-seg"
            style={{ width: `${(s.value / denom) * 100}%`, background: s.color }}
          />
        ))}
      </div>
      <div className="outcome-legend">
        {segments.map((s) => (
          <span className="outcome-legend-item" key={s.label}>
            <span className="outcome-legend-dot" style={{ background: s.color }} />
            {s.label} <b>{s.value}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

function StatMini({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-panel shadow-[var(--shadow-float)] rounded-lg p-4 flex flex-col justify-center gap-1">
      <div className="text-[12px] text-text-faint">{label}</div>
      <div className="text-[22px] font-semibold leading-none">{value}</div>
    </div>
  );
}

/** Runs/day over the trailing window — line + area wash, hover crosshair +
 * tooltip, direct label only on the final point (per the "label selectively"
 * rule), a few rounded gridlines for reference. */
function TrendChart({ data }: { data: { date: string; count: number }[] }) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const W = 600;
  const H = 150;
  const padL = 30;
  const padR = 10;
  const padT = 14;
  const padB = 22;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const max = Math.max(...data.map((d) => d.count), 1);
  const n = data.length;

  const x = (i: number) => padL + (n > 1 ? (i / (n - 1)) * plotW : plotW / 2);
  const y = (v: number) => padT + plotH - (v / max) * plotH;

  const linePath = data.map((d, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(d.count).toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L${x(n - 1).toFixed(1)},${(padT + plotH).toFixed(1)} L${x(0).toFixed(1)},${(padT + plotH).toFixed(1)} Z`;

  const gridSteps = [0, 0.5, 1].map((f) => Math.round(max * f));
  const labelEvery = Math.max(1, Math.ceil(n / 5));

  function handleMove(clientX: number) {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const fraction = (clientX - rect.left) / rect.width;
    const i = Math.round(fraction * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  }

  const last = data[n - 1];

  return (
    <div className="trend-chart-wrap">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="trend-chart"
        onMouseMove={(e) => handleMove(e.clientX)}
        onMouseLeave={() => setHover(null)}
      >
        {gridSteps.map((v, i) => (
          <g key={i}>
            <line x1={padL} x2={W - padR} y1={y(v)} y2={y(v)} className="trend-grid" />
            <text x={padL - 6} y={y(v)} className="trend-axis-label" textAnchor="end" dominantBaseline="middle">
              {v}
            </text>
          </g>
        ))}
        {data.map((d, i) =>
          i % labelEvery === 0 || i === n - 1 ? (
            <text key={i} x={x(i)} y={H - 4} className="trend-axis-label" textAnchor="middle">
              {formatDay(d.date)}
            </text>
          ) : null,
        )}
        <path d={areaPath} className="trend-area" />
        <path d={linePath} className="trend-line" />
        <circle cx={x(n - 1)} cy={y(last.count)} r={4} className="trend-end-dot" />
        <text x={x(n - 1)} y={y(last.count) - 10} className="trend-end-label" textAnchor="end">
          {last.count}
        </text>
        {hover !== null && (
          <>
            <line x1={x(hover)} x2={x(hover)} y1={padT} y2={padT + plotH} className="trend-crosshair" />
            <circle cx={x(hover)} cy={y(data[hover].count)} r={4.5} className="trend-hover-dot" />
          </>
        )}
      </svg>
      {hover !== null && (
        <div
          className="trend-tooltip"
          style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(data[hover].count) / H) * 100}%` }}
        >
          <div className="trend-tooltip-value">{data[hover].count} run{data[hover].count === 1 ? "" : "s"}</div>
          <div className="trend-tooltip-date">{formatDay(data[hover].date)}</div>
        </div>
      )}
    </div>
  );
}

/** Runs by department — magnitude comparison across many categories, so one
 * flat hue (not a rainbow of categorical colors) with length encoding the
 * value; sorted so the busiest agents float to the top. */
function DeptBars({ data }: { data: AnalyticsData["runsByDepartment"] }) {
  const sorted = [...data].sort((a, b) => b.count - a.count);
  const max = Math.max(...sorted.map((d) => d.count), 1);
  return (
    <div className="dept-bars">
      {sorted.map((d) => (
        <div className="dept-bar-row" key={d.key}>
          <span className="dept-bar-label">{d.label}</span>
          <span className="dept-bar-track">
            <span className="dept-bar-fill" style={{ width: `${(d.count / max) * 100}%` }} />
          </span>
          <span className="dept-bar-value">{d.count}</span>
        </div>
      ))}
    </div>
  );
}

function RecentErrors({ data }: { data: AnalyticsData["recentErrors"] }) {
  if (!data.length) return <div className="text-[12.5px] text-text-faint py-2">No errors recently.</div>;
  return (
    <div className="flex flex-col">
      {data.map((e) => (
        <div className="recent-error-row" key={e.id}>
          <AlertCircle size={15} className="text-danger shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-medium truncate">{e.goal}</div>
            <div className="text-[11.5px] text-text-faint truncate">{e.error}</div>
          </div>
          <div className="text-[11px] text-text-faint shrink-0 text-right">
            <div>{e.agentKey}</div>
            <div>{timeAgo(e.createdAt)}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Analytics() {
  const { loading, data, error } = useLazyData("analytics", () => fetchJSON<AnalyticsData>("/api/analytics"));

  if (loading)
    return (
      <ModuleShell title="Analytics">
        <LoadingState />
      </ModuleShell>
    );
  if (error)
    return (
      <ModuleShell title="Analytics">
        <EmptyState message={error} />
      </ModuleShell>
    );
  if (!data)
    return (
      <ModuleShell title="Analytics">
        <EmptyState message="No analytics yet." />
      </ModuleShell>
    );

  const t = data.totals;

  return (
    <ModuleShell title="Analytics" sub="Usage across the whole system.">
      <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-4 mb-4">
        <OutcomesCard totals={t} />
        <div className="grid grid-cols-2 gap-3">
          <StatMini label="Documents" value={t.totalDocuments} />
          <StatMini label="Est. cost" value={formatMoney(t.totalCostUsd ?? 0)} />
          <StatMini label="Linear tasks" value={t.totalLinearTasks ?? 0} />
          <StatMini label="Running now" value={t.runningRuns} />
        </div>
      </div>

      <div className="bg-panel shadow-[var(--shadow-float)] rounded-lg p-5 mb-4">
        <div className="text-[12px] text-text-faint uppercase tracking-wide font-semibold mb-3">Runs per day · last 14 days</div>
        <TrendChart data={data.runsByDay} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-panel shadow-[var(--shadow-float)] rounded-lg p-5">
          <div className="text-[12px] text-text-faint uppercase tracking-wide font-semibold mb-3">Runs by department</div>
          <DeptBars data={data.runsByDepartment} />
        </div>
        <div className="bg-panel shadow-[var(--shadow-float)] rounded-lg p-5">
          <div className="text-[12px] text-text-faint uppercase tracking-wide font-semibold mb-3">Recent errors</div>
          <RecentErrors data={data.recentErrors} />
        </div>
      </div>
    </ModuleShell>
  );
}
