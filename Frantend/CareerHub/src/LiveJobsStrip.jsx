import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import { API_BASE } from "./Config.js";
import MatchBadge from "./MatchBadge.jsx";
import TrackButtons from "./TrackButtons.jsx";
import useTracker from "./useTracker.jsx";

// "Live jobs from across India" shown under the CareerHub jobs on the Find Jobs page.
// It follows the keyword and city the user typed. "View job & apply" opens the real job page.
// If live jobs are not set up or fail to load, this component shows nothing at all.

const SHOW = 6;
const COLORS = ["bg-[#2F80ED]", "bg-[#0B3FA8]", "bg-[#0E7490]", "bg-[#6D28D9]", "bg-[#047857]", "bg-[#B45309]", "bg-[#BE123C]", "bg-[#4338CA]"];
const colorFor = (t) => COLORS[[...String(t || "?")].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];

const ago = (iso) => {
  const t = new Date(iso).getTime();
  if (!t) return "";
  const days = Math.floor((Date.now() - t) / 86400000);
  if (days <= 0) return "Posted today";
  if (days === 1) return "Posted yesterday";
  if (days < 30) return `Posted ${days} days ago`;
  return `Posted ${Math.floor(days / 30)} month${days >= 60 ? "s" : ""} ago`;
};

// Adzuna asks for an "Adzuna" label (at least 116x23 px, linked to Adzuna) on every job they supply
function AdzunaTag() {
  return (
    <a
      href="https://www.adzuna.in"
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-[24px] min-w-[120px] items-center justify-center rounded-md border border-[#D7E3FB] bg-white px-2 text-[11px] font-semibold text-slate-500 hover:text-[#0F5CFF]"
    >
      Jobs by <span className="ml-1 font-extrabold text-[#0F5CFF]">adzuna</span>
    </a>
  );
}

export default function LiveJobsStrip({ keyword = "", location = "" }) {
  const tracker = useTracker();
  const [state, setState] = useState({ loading: true, jobs: [], total: 0, hidden: false });

  // wait a moment after typing, so we do not call the server on every key
  const [q, setQ] = useState({ keyword, location });
  useEffect(() => {
    const t = setTimeout(() => setQ({ keyword: keyword.trim(), location: location.trim() }), 600);
    return () => clearTimeout(t);
  }, [keyword, location]);

  useEffect(() => {
    const ctrl = new AbortController();
    setState((s) => ({ ...s, loading: true }));
    const url = `${API_BASE}/api/external-jobs?what=${encodeURIComponent(q.keyword)}&where=${encodeURIComponent(q.location)}&days=90&page=1`;
    fetch(url, { signal: ctrl.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error("not available");
        const body = await res.json();
        setState({ loading: false, jobs: (body.jobs || []).slice(0, SHOW), total: Number(body.total) || 0, hidden: false });
      })
      .catch((e) => {
        if (e.name !== "AbortError") setState({ loading: false, jobs: [], total: 0, hidden: true });
      });
    return () => ctrl.abort();
  }, [q]);

  if (state.hidden) return null;

  const seeAll = `/live-jobs?${new URLSearchParams({ ...(q.keyword && { q: q.keyword }), ...(q.location && { l: q.location }) }).toString()}`;
  const label = q.keyword || q.location ? `Live jobs matching ${[q.keyword, q.location].filter(Boolean).map((x) => `"${x}"`).join(" in ")}` : "Latest live jobs from across India";

  return (
    <div className="mt-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="text-xl font-bold text-[#0B1B4D]">{label}</h3>
          <p className="text-sm text-slate-500">Real openings from other job sites. You finish applying on the employer's page.</p>
        </div>
        <Link to={seeAll} className="text-sm font-semibold text-[#0F5CFF] hover:underline">
          See all live jobs &rarr;
        </Link>
      </div>

      {state.loading && (
        <div className="space-y-3">
          {[0, 1].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl border border-[#E1E9FA] bg-white" />)}
        </div>
      )}

      {!state.loading && state.jobs.length === 0 && (
        <p className="rounded-2xl border border-dashed border-[#C9DAF8] bg-white p-6 text-center text-sm text-slate-500">
          No live jobs found for this search. Try a different title or a bigger city.
        </p>
      )}

      {!state.loading && state.jobs.length > 0 && (
        <div className="space-y-3">
          {state.jobs.map((job) => (
            <article key={job.id || job.redirectUrl} className="flex flex-col gap-3 rounded-2xl border border-[#E1E9FA] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:gap-4">
              <div className="flex min-w-0 flex-1 gap-4">
                <div className={`${colorFor(job.company)} grid h-12 w-12 shrink-0 place-items-center rounded-xl text-lg font-bold text-white`}>
                  {(job.company || job.title || "?")[0].toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="font-bold leading-snug text-[#0B1B4D]">{job.title}</h4>
                  <p className="text-sm text-slate-600">
                    {job.company || "Company not shown"}
                    {job.location ? <> &bull; {job.location}</> : null}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
                    {job.salary && <span className="rounded-full bg-green-100 px-2.5 py-1 text-green-800">{job.salary}</span>}
                    {job.type && <span className="rounded-full bg-[#EAF2FF] px-2.5 py-1 text-[#0B3FA8]">{job.type}</span>}
                    <MatchBadge title={job.title} text={job.description} />
                    <span className="font-normal text-slate-400">{ago(job.created)}</span>
                  </div>
                  <div className="mt-2"><AdzunaTag /></div>
                  <TrackButtons job={job} tracker={tracker} />
                </div>
              </div>
              {job.redirectUrl && (
                <a
                  href={job.redirectUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow sponsored"
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0F5CFF] px-4 text-sm font-semibold text-white transition hover:brightness-110 active:scale-95"
                >
                  View job &amp; apply <ExternalLink size={14} />
                </a>
              )}
            </article>
          ))}
          <p className="text-center text-xs text-slate-400">
            Jobs by <a href="https://www.adzuna.in" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#0F5CFF] hover:underline">Adzuna</a>
          </p>
        </div>
      )}
    </div>
  );
}