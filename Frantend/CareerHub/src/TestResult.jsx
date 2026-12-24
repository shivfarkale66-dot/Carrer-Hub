import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import Navbar from "./Navbar.jsx";
import { authJson } from "./Authfetch.js";

// Result of a finished test: score, pass or not, and every question with the right answer and explanation.

const LETTERS = ["A", "B", "C", "D"];
const mmss = (sec) => `${Math.floor(sec / 60)}m ${String(sec % 60).padStart(2, "0")}s`;
const color = (p, pass) => (p >= pass ? "#16A34A" : p >= pass - 20 ? "#F59E0B" : "#DC2626");

function Ring({ percent, pass }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const col = color(percent, pass);
  return (
    <div className="relative h-36 w-36 shrink-0">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#E6EEFB" strokeWidth="10" />
        <circle cx="60" cy="60" r={r} fill="none" stroke={col} strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * percent) / 100} style={{ transition: "stroke-dashoffset .8s ease" }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-extrabold text-[#071A4D]">{percent}%</span>
      </div>
    </div>
  );
}

export default function TestResult() {
  const { id } = useParams();
  const loggedIn = !!localStorage.getItem("token");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    if (!loggedIn) return;
    authJson(`/api/tests/attempts/${id}`)
      .then(setData)
      .catch((e) => setError(e.message || "Could not load the result."));
  }, [loggedIn, id]);

  if (!loggedIn) return <Navigate to="/login" replace />;

  const shown = data ? data.review.filter((r) => (filter === "wrong" ? !r.isCorrect : true)) : [];

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FB] text-slate-800">
      <Navbar />
      <main className="flex-1 px-4 py-8 md:py-12">
        <div className="mx-auto max-w-3xl">
          {error && (
            <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center">
              <p className="font-semibold text-red-700">{error}</p>
              <Link to="/tests" className="mt-3 inline-block rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white">All tests</Link>
            </div>
          )}

          {!error && !data && <p className="text-slate-500">Loading your result...</p>}

          {data && (
            <>
              <section className="flex flex-col items-center gap-5 rounded-2xl border border-[#E1E9FA] bg-white p-6 text-center shadow-sm sm:flex-row sm:text-left">
                <Ring percent={data.percent} pass={data.passPercent} />
                <div>
                  <span className={`inline-block rounded-full px-3 py-1 text-sm font-bold ${data.passed ? "bg-green-100 text-green-800" : "bg-red-100 text-red-700"}`}>
                    {data.passed ? "Passed" : "Not passed"}
                  </span>
                  <h1 className="mt-2 text-2xl font-extrabold text-[#071A4D]">{data.title} Test</h1>
                  <p className="text-slate-600">
                    You scored <b>{data.score}</b> out of <b>{data.total}</b>. Pass mark is {data.passPercent}%.
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {data.score} correct &bull; {data.wrong} wrong &bull; {data.skipped} skipped &bull; {mmss(data.timeTakenSec)}
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-3 sm:justify-start">
                    <Link to={`/tests/${data.category}`} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-[#2F80ED] to-[#0B3FA8] px-5 py-2.5 text-sm font-semibold text-white hover:shadow-lg">
                      <RotateCcw size={15} /> Try again
                    </Link>
                    <Link to="/tests" className="rounded-xl border border-[#D7E3FB] px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">
                      All tests
                    </Link>
                  </div>
                </div>
              </section>

              <div className="mt-6 flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#071A4D]">Review your answers</h2>
                <div className="flex gap-1 rounded-lg bg-white p-1 shadow-sm">
                  {[["all", "All"], ["wrong", "Wrong only"]].map(([k, label]) => (
                    <button key={k} type="button" onClick={() => setFilter(k)} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${filter === k ? "bg-[#2F80ED] text-white" : "text-slate-600"}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 space-y-4">
                {shown.length === 0 && <p className="rounded-xl bg-white p-6 text-center text-slate-500">Great, you got every question right.</p>}

                {shown.map((r) => {
                  const number = data.review.indexOf(r) + 1;
                  return (
                    <article key={r.id} className="rounded-2xl border border-[#E1E9FA] bg-white p-5 shadow-sm">
                      <div className="flex items-start gap-3">
                        {r.isCorrect ? <CheckCircle2 className="mt-0.5 shrink-0 text-green-600" size={22} /> : <XCircle className="mt-0.5 shrink-0 text-red-500" size={22} />}
                        <h3 className="whitespace-pre-wrap font-bold text-[#071A4D]">{number}. {r.text}</h3>
                      </div>

                      <div className="mt-3 space-y-2">
                        {r.options.map((opt, i) => {
                          const right = i === r.correct;
                          const mine = i === r.selected;
                          const cls = right ? "border-green-500 bg-green-50" : mine ? "border-red-400 bg-red-50" : "border-[#E1E9FA]";
                          return (
                            <div key={i} className={`flex items-center gap-3 rounded-lg border-2 px-3 py-2 text-sm ${cls}`}>
                              <span className="font-bold text-slate-500">{LETTERS[i]}</span>
                              <span className="flex-1 break-words">{opt}</span>
                              {right && <span className="text-xs font-bold text-green-700">Correct answer</span>}
                              {mine && !right && <span className="text-xs font-bold text-red-600">Your answer</span>}
                              {mine && right && <span className="text-xs font-bold text-green-700">Your answer</span>}
                            </div>
                          );
                        })}
                        {r.selected < 0 && <p className="text-sm font-semibold text-amber-600">You did not answer this question.</p>}
                      </div>

                      {r.explanation && (
                        <p className="mt-3 rounded-lg bg-[#F7FAFF] px-3 py-2 text-sm text-slate-600">
                          <b className="text-[#0B3FA8]">Why: </b>{r.explanation}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}