import { useNavigate } from "react-router-dom";
import {
  JOIN_BEFORE_MIN,
  fmtDate,
  fmtTime,
  getState,
  getTimes,
  isUpcomingState,
  timeUntil,
} from "./InterviewUtils.js";

// Har state ka naam aur rang ek hi jagah (dark theme ke liye halke rang)
const STATE = {
  UPCOMING: { label: "Scheduled", color: "bg-blue-500/15 text-blue-300" },
  JOIN_SOON: { label: "Starting soon", color: "bg-amber-500/15 text-amber-300" },
  LIVE: { label: "Live now", color: "bg-emerald-500/15 text-emerald-300" },
  COMPLETED: { label: "Completed", color: "bg-emerald-500/15 text-emerald-300" },
  CANCELLED: { label: "Cancelled", color: "bg-red-500/15 text-red-300" },
  MISSED: { label: "Missed", color: "bg-gray-500/20 text-gray-300" },
};

function Badge({ color, children }) {
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-medium ${color}`}>
      {children}
    </span>
  );
}

// Ek hi card upcoming aur history dono ke liye
function InterviewCard({ iv, now, onJoin }) {
  const { start } = getTimes(iv);
  const info = STATE[iv.state] || STATE.UPCOMING;
  const upcoming = isUpcomingState(iv.state);
  const canJoin = iv.state === "JOIN_SOON" || iv.state === "LIVE";
  const isAudio = iv.mode === "AUDIO";

  return (
    <li className="rounded-xl border border-white/10 bg-white/5 p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h4 className="truncate font-semibold text-white">{iv.jobTitle}</h4>
          <p className="text-sm text-gray-400">{iv.companyName || "Company"}</p>
          <p className="mt-1 text-sm text-gray-300">
            {fmtDate(start)}, {fmtTime(start)} - {iv.durationMinutes || 30} min
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge
              color={isAudio ? "bg-teal-500/15 text-teal-300" : "bg-purple-500/20 text-purple-300"}
            >
              {isAudio ? "Audio" : "Video"}
            </Badge>
            <Badge color={info.color}>{info.label}</Badge>
            {iv.state === "UPCOMING" && (
              <span className="text-xs text-gray-400">{timeUntil(start, now)}</span>
            )}
          </div>
        </div>

        {upcoming && (
          <div className="shrink-0 sm:text-right">
            <button
              type="button"
              disabled={!canJoin}
              onClick={() => onJoin(iv.id)}
              className="rounded-full bg-orange-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Join Interview
            </button>
            {!canJoin && (
              <p className="mt-2 text-xs text-gray-400">
                Opens {JOIN_BEFORE_MIN} minutes before start
              </p>
            )}
          </div>
        )}
      </div>

      {upcoming && iv.notes && (
        <p className="mt-3 rounded-lg bg-white/5 p-3 text-sm text-gray-300">
          {iv.notes}
        </p>
      )}
    </li>
  );
}

function Section({ title, items, emptyText, now, onJoin }) {
  return (
    <>
      <h3 className="mb-4 text-lg font-semibold text-white">{title}</h3>

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white/20 p-8 text-center text-gray-400">
          {emptyText}
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((iv) => (
            <InterviewCard key={iv.id} iv={iv} now={now} onJoin={onJoin} />
          ))}
        </ul>
      )}
    </>
  );
}

export default function InterviewSection({ items, loading, error, now }) {
  const navigate = useNavigate();

  if (loading) return <p className="text-gray-300">Loading interviews...</p>;
  if (error) return <p className="text-red-400">{error}</p>;

  const all = items.map((iv) => ({ ...iv, state: getState(iv, now) }));
  const byDate = (a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt);

  // upcoming: jo pehle hai wo upar; history: jo naya hai wo upar
  const upcoming = all.filter((iv) => isUpcomingState(iv.state)).sort(byDate);
  const history = all.filter((iv) => !isUpcomingState(iv.state)).sort((a, b) => byDate(b, a));

  const join = (id) => navigate(`/interview/${id}`);

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0A1230] p-6 text-white">
      <Section
        title="Upcoming interviews"
        items={upcoming}
        emptyText="No upcoming interviews. When a company schedules one, it will show up here."
        now={now}
        onJoin={join}
      />

      <div className="mt-10" />

      <Section
        title="Interview history"
        items={history}
        emptyText="Your completed and cancelled interviews will appear here."
        now={now}
        onJoin={join}
      />
    </div>
  );
}