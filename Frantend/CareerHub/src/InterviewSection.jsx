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

// Har state ka naam aur rang ek hi jagah
const STATE = {
  UPCOMING: { label: "Scheduled", color: "bg-blue-100 text-blue-700" },
  JOIN_SOON: { label: "Starting soon", color: "bg-amber-100 text-amber-700" },
  LIVE: { label: "Live now", color: "bg-emerald-100 text-emerald-700" },
  COMPLETED: { label: "Completed", color: "bg-emerald-100 text-emerald-700" },
  CANCELLED: { label: "Cancelled", color: "bg-red-100 text-red-700" },
  MISSED: { label: "Missed", color: "bg-gray-100 text-gray-700" },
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
    <li className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h4 className="truncate font-semibold text-gray-900">{iv.jobTitle}</h4>
          <p className="text-sm text-gray-500">{iv.companyName || "Company"}</p>
          <p className="mt-1 text-sm text-gray-600">
            {fmtDate(start)}, {fmtTime(start)} - {iv.durationMinutes || 30} min
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge
              color={isAudio ? "bg-teal-100 text-teal-700" : "bg-purple-100 text-purple-700"}
            >
              {isAudio ? "Audio" : "Video"}
            </Badge>
            <Badge color={info.color}>{info.label}</Badge>
            {iv.state === "UPCOMING" && (
              <span className="text-xs text-gray-500">{timeUntil(start, now)}</span>
            )}
          </div>
        </div>

        {upcoming && (
          <div className="shrink-0 sm:text-right">
            <button
              type="button"
              disabled={!canJoin}
              onClick={() => onJoin(iv.id)}
              className="rounded-full bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Join Interview
            </button>
            {!canJoin && (
              <p className="mt-2 text-xs text-gray-500">
                Opens {JOIN_BEFORE_MIN} minutes before start
              </p>
            )}
          </div>
        )}
      </div>

      {upcoming && iv.notes && (
        <p className="mt-3 rounded-lg bg-gray-50 p-3 text-sm text-gray-600">
          {iv.notes}
        </p>
      )}
    </li>
  );
}

function Section({ title, items, emptyText, now, onJoin }) {
  return (
    <>
      <h3 className="mb-4 text-lg font-semibold text-gray-900">{title}</h3>

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-gray-500">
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

  if (loading) return <p className="text-gray-600">Loading interviews...</p>;
  if (error) return <p className="text-red-600">{error}</p>;

  const all = items.map((iv) => ({ ...iv, state: getState(iv, now) }));
  const byDate = (a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt);

  // upcoming: jo pehle hai wo upar; history: jo naya hai wo upar
  const upcoming = all.filter((iv) => isUpcomingState(iv.state)).sort(byDate);
  const history = all.filter((iv) => !isUpcomingState(iv.state)).sort((a, b) => byDate(b, a));

  const join = (id) => navigate(`/interview/${id}`);

  return (
    <div className="rounded-2xl bg-white p-6 text-gray-900">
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