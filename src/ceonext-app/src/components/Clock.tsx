import { useEffect, useState } from "react";
import { Calendar } from "./AnimatedIcons";

export default function Clock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const date = now.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  const time = now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="topbar-clock">
      <span className="topbar-clock-text">
        <span className="topbar-clock-date">{date}</span>
        <span className="topbar-clock-time">{time}</span>
      </span>
      <Calendar size={26} />
      <span className="tooltip-label">{now.toLocaleString()}</span>
    </div>
  );
}
