import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { ExternalLink, Trash2 } from "lucide-react";
import Navbar from "./Navbar.jsx";
import useTracker, { STATUSES, STATUS_LABEL } from "./useTracker.jsx";

// Job Tracker: every live job the candidate saved or applied to, in one board.
// Columns: Saved, Applied, Interview, Offer, Rejected. Saved in the backend, so it is the same on every device.

const HEAD = {
  SAVED: "border-t-[#2F80ED]",
  APPLIED: "border-t-[#0E7490]",
  INTERVIEW: "border-t-[#F59E0B]",
  OFFER: "border-t-[#16A34A]",
  REJECTED: "border-t-[#94A3B8]",
};

const ago = (iso) => {
  const t = new Date(iso).getTime();
  if (!t) return "";
  const days = Math.floor((Date.now() - t) / 86400000);
  if (days <= 0) return "Updated today";
  if (days === 1) return "Updated yesterday";
  return `Updated ${days} days ago`;
};

export default function Tracker() {
  const tracker = useTracker();
  const [tab, setTab] = useState("APPLIED");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  if (!tracker.loggedIn) return <Navigate to="/login" replace />;

  const act = async (id, fn) => {
    setBusyId(id);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e.message || "Something went wrong.");
    } finally {
      setBusyId(null);
    }
  };

  const grouped = Object.fromEntries(STATUSES.map((s) => [s, tracker.items.filter((t) => t.status === s)]));
  const total = tracker.items.length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FB] text-slate-800">
      <Navbar />

      <main className="flex-1 px-4 py-8 md:px-8 md:py-12">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-3xl font-extrabold text-[#071A4D]">Job Tracker</h1>
          <p className="mt-1 text-slate-600">
            Keep every job you saved or applied to in one place. Add jobs from{" "}
            <Link to="/live-jobs" className="font-semibold text-[#2F80ED] hover:underline">Live Jobs</Link> with the Save and I applied buttons.
          </p>

          {error && <p className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>}
          {tracker.error && <p className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">{tracker.error}</p>}

          {/* phone: choose a column */}
          <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden">
            {STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setTab(s)}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  tab === s ? "bg-[#2F80ED] text-white" : "bg-white text-slate-600 shadow-sm"
                }`}
              >
                {STATUS_LABEL[s]} ({grouped[s].length})
              </button>
            ))}
          </div>

          {tracker.loading && <p className="mt-8 text-slate-500">Loading your jobs...</p>}

          {!tracker.loading && total === 0 && !tracker.error && (
            <div className="mt-8 rounded-2xl border border-dashed border-[#C9DAF8] bg-white p-10 text-center">
              <p className="text-lg font-bold text-[#071A4D]">No jobs tracked yet</p>
              <p className="mt-1 text-sm text-slate-500">Open Live Jobs, press Save on a job, or I applied after you apply.</p>
              <Link to="/live-jobs" className="mt-4 inline-block rounded-xl bg-[#2F80ED] px-5 py-2.5 font-semibold text-white hover:bg-[#0B3FA8]">
                Find live jobs
              </Link>
            </div>
          )}

          {!tracker.loading && total > 0 && (
            <div className="mt-6 grid gap-4 lg:grid-cols-5">
              {STATUSES.map((s) => (
                <section key={s} className={`${tab === s ? "block" : "hidden"} lg:block`}>
                  <h2 className={`mb-3 hidden rounded-xl border-t-4 bg-white px-4 py-3 font-bold text-[#071A4D] shadow-sm lg:block ${HEAD[s]}`}>
                    {STATUS_LABEL[s]} <span className="ml-1 text-sm font-semibold text-slate-400">{grouped[s].length}</span>
                  </h2>

                  <div className="space-y-3">
                    {grouped[s].length === 0 && (
                      <p className="rounded-xl border border-dashed border-[#D7E3FB] px-4 py-6 text-center text-sm text-slate-400">Nothing here</p>
                    )}

                    {grouped[s].map((t) => (
                      <article key={t.id} className={`rounded-xl border border-[#E1E9FA] bg-white p-4 shadow-sm ${busyId === t.id ? "opacity-60" : ""}`}>
                        <h3 className="font-bold leading-snug text-[#071A4D]">{t.title}</h3>
                        <p className="text-sm text-slate-600">
                          {t.company || "Company not shown"}
                          {t.location ? <> &bull; {t.location}</> : null}
                        </p>
                        {t.salary && <p className="mt-1 text-xs font-semibold text-green-700">{t.salary}</p>}
                        <p className="mt-1 text-xs text-slate-400">{ago(t.updatedAt)}</p>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <select
                            value={t.status}
                            disabled={busyId === t.id}
                            onChange={(e) => act(t.id, () => tracker.setStatus(t.id, e.target.value))}
                            aria-label="Move to"
                            className="h-9 min-w-0 flex-1 rounded-lg border border-[#D7E3FB] bg-white px-2 text-sm outline-none focus:border-[#2F80ED]"
                          >
                            {STATUSES.map((x) => <option key={x} value={x}>{STATUS_LABEL[x]}</option>)}
                          </select>

                          {t.url && (
                            <a
                              href={t.url}
                              target="_blank"
                              rel="noopener noreferrer nofollow"
                              aria-label="Open job"
                              className="grid h-9 w-9 place-items-center rounded-lg border border-[#D7E3FB] text-[#2F80ED] hover:bg-[#EAF2FF]"
                            >
                              <ExternalLink size={16} />
                            </a>
                          )}

                          <button
                            type="button"
                            aria-label="Remove"
                            onClick={() => window.confirm("Remove this job from your tracker?") && act(t.id, () => tracker.remove(t.id))}
                            className="grid h-9 w-9 place-items-center rounded-lg border border-[#D7E3FB] text-red-500 hover:bg-red-50"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}