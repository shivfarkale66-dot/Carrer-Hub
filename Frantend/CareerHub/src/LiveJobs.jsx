import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ExternalLink, MapPin, Search, ShieldAlert } from "lucide-react";
import Navbar from "./Navbar.jsx";
import { API_BASE } from "./Config.js";
import MatchBadge, { MatchHint } from "./MatchBadge.jsx";
import TrackButtons from "./TrackButtons.jsx";
import useTracker from "./useTracker.jsx";

// Live jobs from the backend (/api/external-jobs, powered by the Adzuna API).
// We only SHOW the jobs. "Apply" opens the original job page, where the real application is done.

const POPULAR = ["Java Developer", "React Developer", "Python Developer", "Data Analyst", "Digital Marketing", "Accountant", "Sales Executive", "Customer Support"];
const CITIES = ["Bhopal", "Indore", "Delhi", "Mumbai", "Bengaluru", "Pune", "Hyderabad", "Chennai"];
const DAY_OPTIONS = [["30", "Last 30 days"], ["90", "Last 3 months"], ["180", "Last 6 months"], ["0", "Any time"]];
const COLORS = ["bg-[#2F80ED]", "bg-[#0B3FA8]", "bg-[#0E7490]", "bg-[#6D28D9]", "bg-[#047857]", "bg-[#B45309]", "bg-[#BE123C]", "bg-[#4338CA]"];

const colorFor = (text) => COLORS[[...String(text || "?")].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];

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

function Skeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-[#E1E9FA] bg-white p-5">
      <div className="flex gap-4">
        <div className="h-14 w-14 rounded-xl bg-slate-200" />
        <div className="flex-1 space-y-3">
          <div className="h-4 w-2/3 rounded bg-slate-200" />
          <div className="h-3 w-1/3 rounded bg-slate-200" />
          <div className="h-3 w-full rounded bg-slate-200" />
        </div>
      </div>
    </div>
  );
}

export default function LiveJobs() {
  const [params, setParams] = useSearchParams();
  const tracker = useTracker();
  const q = params.get("q") || "";
  const l = params.get("l") || "";
  const days = params.get("d") ?? "90";
  const page = Math.max(1, Number(params.get("p")) || 1);

  const [what, setWhat] = useState(q);
  const [where, setWhere] = useState(l);
  const [state, setState] = useState({ loading: true, error: "", notReady: false, data: null });
  const [tick, setTick] = useState(0);
  const topRef = useRef(null);

  // keep the two inputs in sync when the address changes (back button, chips)
  useEffect(() => {
    setWhat(q);
    setWhere(l);
  }, [q, l]);

  useEffect(() => {
    const ctrl = new AbortController();
    setState((s) => ({ ...s, loading: true, error: "", notReady: false }));

    const url = `${API_BASE}/api/external-jobs?what=${encodeURIComponent(q)}&where=${encodeURIComponent(l)}&days=${days}&page=${page}`;
    fetch(url, { signal: ctrl.signal })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (res.status === 503 && body.configured === false) {
          setState({ loading: false, error: "", notReady: true, data: null });
        } else if (!res.ok) {
          setState({ loading: false, error: body.message || "Could not load jobs. Please try again.", notReady: false, data: null });
        } else {
          setState({ loading: false, error: "", notReady: false, data: body });
        }
      })
      .catch((e) => {
        if (e.name !== "AbortError") {
          setState({ loading: false, error: "Could not reach the server. Check your internet and try again.", notReady: false, data: null });
        }
      });
    return () => ctrl.abort();
  }, [q, l, days, page, tick]);

  const go = useCallback(
    (next) => {
      const p = new URLSearchParams();
      if (next.q) p.set("q", next.q);
      if (next.l) p.set("l", next.l);
      if (next.d !== undefined && next.d !== "90") p.set("d", next.d);
      if (next.p && next.p > 1) p.set("p", String(next.p));
      setParams(p);
    },
    [setParams]
  );

  const submit = (e) => {
    e.preventDefault();
    go({ q: what.trim(), l: where.trim(), d: days, p: 1 });
  };

  const changePage = (p) => {
    go({ q, l, d: days, p });
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const { loading, error, notReady, data } = state;
  const jobs = data?.jobs || [];

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FB] text-slate-800">
      <Navbar />

      <main className="flex-1 px-4 py-8 md:px-10 md:py-12">
        <div className="mx-auto max-w-5xl">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-white p-1 shadow-sm sm:inline-grid sm:w-[360px]">
            <Link to="/jobs" className="flex h-10 items-center justify-center rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-50">
              CareerHub Jobs
            </Link>
            <span className="flex h-10 items-center justify-center rounded-lg bg-[#2F80ED] text-sm font-semibold text-white">Live Jobs</span>
          </div>

          <h1 ref={topRef} className="mt-6 scroll-mt-28 text-3xl font-extrabold text-[#071A4D] md:text-4xl">
            Live jobs from across India
          </h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            Fresh openings, updated in real time. Press <b>View job &amp; apply</b> to open the full job. You finish your application on the employer's page.
          </p>

          <form onSubmit={submit} className="mt-6 rounded-2xl border border-[#E1E9FA] bg-white p-4 shadow-sm">
            <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
              <div className="relative">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={what}
                  onChange={(e) => setWhat(e.target.value)}
                  maxLength={60}
                  placeholder="Job title or skill"
                  className="h-12 w-full rounded-xl border border-[#D7E3FB] pl-10 pr-3 outline-none focus:border-[#2F80ED] focus:ring-2 focus:ring-[#2F80ED]/20"
                />
              </div>
              <div className="relative">
                <MapPin size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={where}
                  onChange={(e) => setWhere(e.target.value)}
                  maxLength={60}
                  placeholder="City (for example Bhopal)"
                  className="h-12 w-full rounded-xl border border-[#D7E3FB] pl-10 pr-3 outline-none focus:border-[#2F80ED] focus:ring-2 focus:ring-[#2F80ED]/20"
                />
              </div>
              <button type="submit" className="h-12 rounded-xl bg-gradient-to-br from-[#2F80ED] to-[#0B3FA8] px-8 font-semibold text-white transition hover:shadow-lg active:scale-95">
                Search
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {POPULAR.map((p) => (
                <button key={p} type="button" onClick={() => go({ q: p, l, d: days, p: 1 })} className="rounded-full bg-[#EAF2FF] px-3 py-1 text-sm font-medium text-[#0B3FA8] hover:bg-[#2F80ED] hover:text-white">
                  {p}
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2">
              <label htmlFor="days" className="text-sm font-semibold text-slate-600">Posted</label>
              <select
                id="days"
                value={days}
                onChange={(e) => go({ q, l, d: e.target.value, p: 1 })}
                className="h-9 rounded-lg border border-[#D7E3FB] bg-white px-2 text-sm outline-none focus:border-[#2F80ED]"
              >
                {DAY_OPTIONS.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
              </select>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {CITIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => go({ q, l: c, d: days, p: 1 })}
                  className={`rounded-full border px-3 py-1 text-sm font-medium transition ${
                    l.toLowerCase() === c.toLowerCase() ? "border-[#2F80ED] bg-[#2F80ED] text-white" : "border-[#D7E3FB] text-slate-600 hover:border-[#2F80ED]"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </form>

          <p className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            <ShieldAlert size={16} className="mt-0.5 shrink-0" />
            Never pay money to get a job. A real employer will not ask you for fees.
          </p>

          <div className="mt-6">
            {loading && (
              <div className="space-y-4">
                {[0, 1, 2, 3].map((i) => <Skeleton key={i} />)}
              </div>
            )}

            {!loading && notReady && (
              <div className="rounded-2xl border border-dashed border-[#C9DAF8] bg-white p-8 text-center">
                <p className="text-lg font-bold text-[#071A4D]">Live jobs are coming soon</p>
                <p className="mt-1 text-sm text-slate-500">Meanwhile, browse the jobs posted directly on CareerHub.</p>
                <Link to="/jobs" className="mt-4 inline-block rounded-xl bg-[#2F80ED] px-5 py-2.5 font-semibold text-white hover:bg-[#0B3FA8]">
                  CareerHub Jobs
                </Link>
              </div>
            )}

            {!loading && error && (
              <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center">
                <p className="font-semibold text-red-700">{error}</p>
                <button type="button" onClick={() => setTick((t) => t + 1)} className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700">
                  Try again
                </button>
              </div>
            )}

            {!loading && data && (
              <>
                <p className="mb-4 text-slate-600">
                  {data.total > 0 ? (
                    <>
                      <b className="text-[#071A4D]">{Number(data.total).toLocaleString("en-IN")}</b> jobs found
                      {q ? <> for <b>{q}</b></> : null}
                      {l ? <> in <b>{l}</b></> : null}
                    </>
                  ) : (
                    "No jobs found. Try a different title or city."
                  )}
                </p>

                <MatchHint />

                <div className="space-y-4">
                  {jobs.map((job) => (
                    <article key={job.id || job.redirectUrl} className="rounded-2xl border border-[#E1E9FA] bg-white p-5 shadow-sm transition hover:shadow-md">
                      <div className="flex gap-4">
                        <div className={`${colorFor(job.company)} grid h-14 w-14 shrink-0 place-items-center rounded-xl text-xl font-bold text-white`}>
                          {(job.company || job.title || "?")[0].toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h2 className="text-lg font-bold leading-snug text-[#071A4D]">{job.title}</h2>
                          <p className="text-sm text-slate-600">
                            {job.company || "Company not shown"}
                            {job.location ? <> &bull; {job.location}</> : null}
                          </p>

                          <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
                            {job.salary && <span className="rounded-full bg-green-100 px-2.5 py-1 text-green-800">{job.salary}</span>}
                            {job.type && <span className="rounded-full bg-[#EAF2FF] px-2.5 py-1 text-[#0B3FA8]">{job.type}</span>}
                            {job.category && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">{job.category}</span>}
                            <MatchBadge title={job.title} text={job.description} />
                          </div>

                          {job.description && <p className="mt-3 text-sm text-slate-600">{job.description}</p>}

                          <TrackButtons job={job} tracker={tracker} />

                          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                            <span className="flex flex-wrap items-center gap-3">
                              <span className="text-xs text-slate-400">{ago(job.created)}</span>
                              <AdzunaTag />
                            </span>
                            {job.redirectUrl && (
                              <a
                                href={job.redirectUrl}
                                target="_blank"
                                rel="noopener noreferrer nofollow sponsored"
                                className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-br from-[#2F80ED] to-[#0B3FA8] px-5 text-sm font-semibold text-white transition hover:shadow-lg active:scale-95"
                              >
                                View job &amp; apply <ExternalLink size={15} />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>

                {data.pages > 1 && (
                  <div className="mt-6 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => changePage(page - 1)}
                      className="flex h-10 items-center gap-2 rounded-lg border border-[#D7E3FB] bg-white px-4 text-sm font-semibold disabled:opacity-40"
                    >
                      <ArrowLeft size={16} /> Previous
                    </button>
                    <span className="text-sm text-slate-600">Page {page} of {data.pages}</span>
                    <button
                      type="button"
                      disabled={page >= data.pages}
                      onClick={() => changePage(page + 1)}
                      className="flex h-10 items-center gap-2 rounded-lg border border-[#D7E3FB] bg-white px-4 text-sm font-semibold disabled:opacity-40"
                    >
                      Next <ArrowRight size={16} />
                    </button>
                  </div>
                )}

                <p className="mt-6 text-center text-xs text-slate-400">
                  Jobs by <a href={data.attributionUrl || "https://www.adzuna.in"} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#2F80ED] hover:underline">Adzuna</a>.
                  The job opens on Adzuna, which takes you to the employer to apply.
                </p>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}