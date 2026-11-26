import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAppData } from "../AppData";
import { useLazyData } from "../useLazyData";
import { fetchJSON, type Schedule } from "../api";
import { timeAgo } from "../format";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function scheduleOccursOn(schedule: Schedule, dateStr: string): boolean {
  const r = schedule.recurrence;
  if (r.type === "once") return r.date === dateStr;
  if (dateStr < r.startDate) return false;
  if (r.endDate && dateStr > r.endDate) return false;
  if (r.type === "daily") return true;
  const weekday = new Date(`${dateStr}T00:00:00`).getDay();
  return r.weekdays.includes(weekday);
}

export default function Rail({ onOpenRun }: { onOpenRun: (id: string) => void }) {
  const { runs } = useAppData();
  // The backend only ever sets status to "running" | "success" | "error" —
  // there's no separate queued/pending state — so this is genuinely empty
  // most of the time (runs finish in seconds-to-minutes). Rather than
  // showing "All clear" for nearly the entire session, fall back to the
  // most recent runs (any status) when nothing is actively running, so the
  // card almost always has something useful to click into.
  const active = runs.filter((r) => !r.archived && r.status === "running");
  const recent = runs.filter((r) => !r.archived).slice(0, 4);
  const queue = active.length ? active : recent;
  const { data, loading, error } = useLazyData("scheduler", () => fetchJSON<Schedule[]>("/api/schedule"));
  const today = new Date();
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const firstDay = (month.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const label = month.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  function moveMonth(offset: number) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  }
  return (
    <aside className="rail" aria-label="Task queue and calendar">
      <section className="card task-queue">
        <div className="card-title">Task queue <span>{active.length}</span></div>
        <p className="rail-description">{active.length ? "What your team is working on." : "Nothing running right now — recent tasks:"}</p>
        <div className="task-queue-list">
          {queue.length ? queue.map((run) => (
            <button type="button" className="run-row" key={run.id} onClick={() => onOpenRun(run.id)}>
              <div className="run-row-goal">{run.goal}</div>
              <div className="run-row-meta">
                <span className={`status-pill ${run.status}`}>{run.status}</span>
                <span>{timeAgo(run.createdAt)}</span>
              </div>
            </button>
          )) : <div className="card-empty">All clear.<br />Send a prompt to add your next task.</div>}
        </div>
      </section>
      <section className="card calendar-card" aria-label="Calendar">
        <div className="card-title">Calendar</div>
        <div className="calendar-heading">
          <span aria-live="polite">{label}</span>
          <button onClick={() => moveMonth(-1)} aria-label="Previous month"><ChevronLeft size={19} strokeWidth={2.4} /></button>
          <button onClick={() => moveMonth(1)} aria-label="Next month"><ChevronRight size={19} strokeWidth={2.4} /></button>
        </div>
        <div className="calendar-grid" aria-label={label}>
          {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((day) => <span className="calendar-weekday" key={day}>{day}</span>)}
          {Array.from({ length: firstDay }, (_, index) => <span key={`blank-${index}`} />)}
          {Array.from({ length: days }, (_, index) => {
            const day = index + 1;
            const isToday = day === today.getDate() && month.getMonth() === today.getMonth() && month.getFullYear() === today.getFullYear();
            const dateStr = `${month.getFullYear()}-${pad(month.getMonth() + 1)}-${pad(day)}`;
            const hasSchedule = (data ?? []).some((schedule) => scheduleOccursOn(schedule, dateStr));
            const className = [isToday ? "calendar-today" : "", hasSchedule ? "calendar-has-schedule" : ""].filter(Boolean).join(" ");
            return <span key={day} className={className || undefined} aria-current={isToday ? "date" : undefined}>{day}</span>;
          })}
        </div>
        <div className="calendar-schedules">
          <p className="rail-description">Scheduled automations</p>
          {loading ? <p className="card-empty">Loading schedule...</p> : error ? <p className="card-empty" role="alert">Could not load the schedule.</p> : data?.length ? data.map((schedule) => (
            <div className="schedule-preview" key={schedule.id}>
              <span>{schedule.label}</span><small>{schedule.time} · {schedule.enabled ? "Enabled" : "Paused"}</small>
            </div>
          )) : <p className="card-empty">No scheduled automations yet.</p>}
        </div>
      </section>
    </aside>
  );
}
