import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import {
  getLoggedInUser,
  getApplications,
  getSavedJobs,
  removeSavedJob,
  syncFromServer,
  removeApplication,
} from "./Storage";
import useMyInterviews from "./UseMyInterviews.js";
import InterviewSection from "./InterviewSection.jsx";
import UpcomingInterviewBanner from "./UpcomingInterviewBanner.jsx";
import { getState, isUpcomingState } from "./InterviewUtils.js";

const STATUS_STYLES = {
  Applied: "bg-blue-100 text-blue-700 border-blue-200",
  "In review": "bg-amber-100 text-amber-700 border-amber-200",
  Shortlisted: "bg-emerald-100 text-emerald-700 border-emerald-200",
  Interview: "bg-green-100 text-green-700 border-green-200",
  Confirmed: "bg-teal-100 text-teal-700 border-teal-200",
  Rejected: "bg-red-100 text-red-700 border-red-200",
  Cancelled: "bg-slate-100 text-slate-600 border-slate-200",
};
// what the person reads (the saved status stays the same)
const STATUS_LABELS = { "In review": "Under review" };

const readList = (key) => {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

const formatDate = (iso) => {
  const d = new Date(iso);
  if (isNaN(d)) return "-";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const tabFromParams = (params) => {
  const t = params.get("tab");
  return t === "saved" || t === "interviews" ? t : "applied";
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [applications, setApplications] = useState([]);
  const [saved, setSaved] = useState([]);
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(tabFromParams(searchParams));
  const [filter, setFilter] = useState("All");

  const interviewData = useMyInterviews();
  const upcomingCount = interviewData.items.filter((iv) =>
    isUpcomingState(getState(iv, interviewData.now))
  ).length;

  useEffect(() => {
    setTab(tabFromParams(searchParams));
  }, [searchParams]);

  useEffect(() => {
    const u = getLoggedInUser();
    if (!u) {
      navigate("/login", { replace: true });
      return;
    }
    setUser(u);
    setApplications(getApplications());
    setSaved(getSavedJobs());
    // the status can change while the person is away (the recruiter moves it): load it again
    syncFromServer()
      .then(() => {
        setApplications(getApplications());
        setSaved(getSavedJobs());
      })
      .catch(() => {
        /* the saved copy stays on the screen */
      });
  }, [navigate]);

  const withdraw = async (id) => {
    if (!window.confirm("Withdraw this application?")) return;
    const ok = await removeApplication(id); // cancels it in the database too
    if (!ok) window.alert("Could not withdraw the application. Please try again.");
    setApplications(getApplications());
  };

  const removeSaved = (id) => {
    removeSavedJob(id);
    setSaved(getSavedJobs());
  };

  const statuses = ["All", "Applied", "In review", "Shortlisted", "Interview", "Confirmed", "Rejected", "Cancelled"];
  const visibleApps =
    filter === "All"
      ? applications
      : applications.filter((a) => a.status === filter);

  const statusOf = (a) => a.status || "Applied";
  const underReviewCount = applications.filter((a) => ["Applied", "In review", "Shortlisted"].includes(statusOf(a))).length;
  const interviewStatusCount = applications.filter((a) => ["Interview", "Confirmed"].includes(statusOf(a))).length;
  const rejectedCount = applications.filter((a) => statusOf(a) === "Rejected").length;
  const canWithdraw = (a) => !["Cancelled", "Rejected"].includes(statusOf(a));

  if (!user) return null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          {/* Dashboard header */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              {user.photo ? (
                <img
                  src={user.photo}
                  alt={user.name}
                  className="h-16 w-16 rounded-full border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-2xl font-bold text-blue-700">
                  {user.name.charAt(0).toUpperCase()}
                </div>
              )}

              <div>
                <h1 className="text-2xl font-bold sm:text-3xl">
                  Hi, {user.name}
                </h1>
                <p className="mt-1 text-slate-600">
                  {applications.length === 0
                    ? "You have not applied to any job yet."
                    : `You have applied to ${applications.length} job${
                        applications.length > 1 ? "s" : ""
                      }.`}
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <Link
                to="/jobs"
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
              >
                Find jobs
              </Link>
              <Link
                to="/profile"
                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700"
              >
                Edit profile
              </Link>
            </div>
          </div>

          {/* Upcoming interview */}
          <UpcomingInterviewBanner
            items={interviewData.items}
            now={interviewData.now}
          />

          {/* Statistics */}
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              { label: "Applied", value: applications.length },
              { label: "Interviews", value: upcomingCount },
              {
                label: "Shortlisted",
                value: applications.filter((a) => a.status === "Shortlisted")
                  .length,
              },
              { label: "Saved jobs", value: saved.length },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-slate-200 bg-white p-5"
              >
                <p className="text-3xl font-bold text-blue-600">
                  {item.value}
                </p>
                <p className="mt-1 text-sm text-slate-600">{item.label}</p>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div className="mt-10 flex gap-6 border-b border-slate-200">
            {[
              ["applied", "Applied jobs", 0],
              ["interviews", "Interviews", upcomingCount],
              ["saved", "Saved jobs", 0],
            ].map(([key, label, badge]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`border-b-2 px-1 pb-3 text-sm font-semibold ${
                  tab === key
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-slate-600"
                }`}
              >
                {label}
                {badge > 0 && (
                  <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-700">
                    {badge}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Applied jobs: "My applications" */}
          {tab === "applied" && (
            <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
              <h2 className="text-xl font-bold text-slate-900">My applications</h2>
              <p className="mt-1 text-sm text-slate-500">Track every job you&apos;ve applied to in one place.</p>

              <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
                {[
                  { label: "Total", value: applications.length },
                  { label: "Under review", value: underReviewCount },
                  { label: "Interview", value: interviewStatusCount },
                  { label: "Rejected", value: rejectedCount },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl bg-slate-100 px-4 py-3">
                    <p className="text-sm text-slate-500">{item.label}</p>
                    <p className="mt-1 text-2xl font-semibold text-slate-900">{item.value}</p>
                  </div>
                ))}
              </div>

              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                aria-label="Filter by status"
                className="mt-4 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800"
              >
                <option value="All">All statuses</option>
                {statuses
                  .filter((status) => status !== "All")
                  .map((status) => (
                    <option key={status} value={status}>
                      {STATUS_LABELS[status] || status}
                    </option>
                  ))}
              </select>

              {visibleApps.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    text={
                      applications.length === 0
                        ? "Apply to a job and it will show up here."
                        : "No applications with this status."
                    }
                    actionLabel="Browse jobs"
                    to="/jobs"
                  />
                </div>
              ) : (
                <>
                  {/* laptop: table */}
                  <div className="mt-4 hidden overflow-hidden rounded-xl border border-slate-200 md:block">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-100 text-slate-500">
                        <tr>
                          <th className="px-4 py-3 font-medium">Job</th>
                          <th className="px-4 py-3 font-medium">Applied on</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 text-right font-medium">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleApps.map((application) => (
                          <tr key={application.id} className="border-t border-slate-200">
                            <td className="px-4 py-3">
                              <p className="font-semibold text-slate-900">{application.title}</p>
                              <p className="text-xs text-slate-500">
                                {application.company}
                                {application.location ? ` \u00b7 ${application.location}` : ""}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-slate-600">{formatDate(application.appliedOn)}</td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded-full border px-3 py-1 text-xs font-medium ${
                                  STATUS_STYLES[statusOf(application)] || STATUS_STYLES.Applied
                                }`}
                              >
                                {STATUS_LABELS[statusOf(application)] || statusOf(application)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex justify-end gap-2">
                                <Link
                                  to={`/jobs?keyword=${encodeURIComponent(application.title || "")}`}
                                  className="rounded-lg border border-slate-300 px-4 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
                                >
                                  View
                                </Link>
                                {canWithdraw(application) && (
                                  <button
                                    type="button"
                                    onClick={() => withdraw(application.id)}
                                    className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
                                  >
                                    Withdraw
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* phone: cards */}
                  <ul className="mt-4 space-y-3 md:hidden">
                    {visibleApps.map((application) => (
                      <li key={application.id} className="rounded-xl border border-slate-200 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900">{application.title}</p>
                            <p className="text-xs text-slate-500">
                              {application.company}
                              {application.location ? ` \u00b7 ${application.location}` : ""}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
                              STATUS_STYLES[statusOf(application)] || STATUS_STYLES.Applied
                            }`}
                          >
                            {STATUS_LABELS[statusOf(application)] || statusOf(application)}
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-slate-500">Applied on {formatDate(application.appliedOn)}</p>
                        <div className="mt-3 flex gap-2">
                          <Link
                            to={`/jobs?keyword=${encodeURIComponent(application.title || "")}`}
                            className="flex-1 rounded-lg border border-slate-300 py-2 text-center text-sm font-medium text-slate-800"
                          >
                            View
                          </Link>
                          {canWithdraw(application) && (
                            <button
                              type="button"
                              onClick={() => withdraw(application.id)}
                              className="flex-1 rounded-lg border border-red-300 py-2 text-sm font-medium text-red-600"
                            >
                              Withdraw
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          )}
          {/* Interviews */}
          {tab === "interviews" && (
            <section className="mt-6">
              <InterviewSection {...interviewData} />
            </section>
          )}

          {/* Saved jobs */}
          {tab === "saved" && (
            <section className="mt-6">
              {saved.length === 0 ? (
                <EmptyState
                  text="Save jobs you like and they will show up here."
                  actionLabel="Browse jobs"
                  to="/jobs"
                />
              ) : (
                <ul className="grid gap-4 md:grid-cols-2">
                  {saved.map((job) => (
                    <li
                      key={job.id}
                      className="rounded-lg border border-slate-200 bg-white p-5"
                    >
                      <h3 className="text-lg font-semibold">{job.title}</h3>
                      <p className="text-sm text-slate-600">
                        {job.company}
                        {job.location ? `, ${job.location}` : ""}
                      </p>
                      {job.salary && (
                        <p className="mt-1 text-sm text-blue-600">
                          {job.salary}
                        </p>
                      )}
                      <div className="mt-4 flex gap-3">
                        <Link
                          to={`/apply/${job.id}`}
                          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
                        >
                          Apply now
                        </Link>
                        <button
                          onClick={() => removeSaved(job.id)}
                          className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                        >
                          Remove
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

function EmptyState({ text, actionLabel, to }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
      <p className="text-slate-600">{text}</p>
      <Link
        to={to}
        className="mt-4 inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
      >
        {actionLabel}
      </Link>
    </div>
  );
}