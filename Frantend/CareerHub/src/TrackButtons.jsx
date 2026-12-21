import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bookmark, BookmarkCheck, CheckCircle2 } from "lucide-react";
import { STATUS_LABEL } from "./useTracker.jsx";

// "Save" and "I applied" buttons under a live job. `tracker` comes from useTracker() of the list.
export default function TrackButtons({ job, tracker }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const entry = tracker.byExternal.get(String(job.id || job.redirectUrl || "").slice(0, 80));
  const status = entry?.status;

  const run = async (fn) => {
    if (!tracker.loggedIn) {
      navigate("/login");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const toggleSave = () => run(() => (status === "SAVED" ? tracker.remove(entry.id) : status ? Promise.resolve() : tracker.track(job, "SAVED")));
  const markApplied = () => run(() => tracker.track(job, "APPLIED"));

  const applied = status && status !== "SAVED";

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      {!applied && (
        <button
          type="button"
          disabled={busy}
          onClick={toggleSave}
          className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-semibold transition active:scale-95 disabled:opacity-60 ${
            status === "SAVED" ? "border-[#0F5CFF] bg-[#E4EEFF] text-[#0F5CFF]" : "border-[#D7E3FB] text-slate-600 hover:border-[#0F5CFF] hover:text-[#0F5CFF]"
          }`}
        >
          {status === "SAVED" ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
          {status === "SAVED" ? "Saved" : "Save"}
        </button>
      )}

      {!applied && (
        <button
          type="button"
          disabled={busy}
          onClick={markApplied}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D7E3FB] px-3 text-sm font-semibold text-slate-600 transition hover:border-green-600 hover:text-green-700 active:scale-95 disabled:opacity-60"
        >
          <CheckCircle2 size={16} /> I applied
        </button>
      )}

      {applied && (
        <Link to="/tracker" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-green-100 px-3 text-sm font-semibold text-green-800">
          <CheckCircle2 size={16} /> {STATUS_LABEL[status]} · open tracker
        </Link>
      )}

      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}