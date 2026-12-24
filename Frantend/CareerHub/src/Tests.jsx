import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Clock } from "lucide-react";
import Navbar from "./Navbar.jsx";
import { authJson } from "./Authfetch.js";

// Skill tests: Java, Python, C++ and SQL (10 random MCQ, 15 minutes, automatic result)

const INFO = {
  java: { icon: "\u2615", about: "Core Java, OOP, collections, exceptions and Spring Boot basics." },
  python: { icon: "\uD83D\uDC0D", about: "Syntax, data types, loops, functions and error handling." },
  cpp: { icon: "\u2699\uFE0F", about: "Pointers, references, classes, STL and memory basics." },
  sql: { icon: "\uD83D\uDDC4\uFE0F", about: "SELECT, joins, grouping, keys and table commands." },
};

const mmss = (sec) => `${Math.floor(sec / 60)}m ${String(sec % 60).padStart(2, "0")}s`;
const when = (iso) => {
  const d = new Date(iso);
  return isNaN(d) ? "" : d.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
};

export default function Tests() {
  const loggedIn = !!localStorage.getItem("token");
  const [tests, setTests] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loggedIn) return;
    Promise.all([authJson("/api/tests"), authJson("/api/tests/attempts")])
      .then(([t, h]) => {
        setTests(Array.isArray(t) ? t : []);
        setHistory(Array.isArray(h) ? h : []);
      })
      .catch((e) => setError(e.message || "Could not load the tests."))
      .finally(() => setLoading(false));
  }, [loggedIn]);

  if (!loggedIn) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FB] text-slate-800">
      <Navbar />

      <main className="flex-1 px-4 py-8 md:px-8 md:py-12">
        <div className="mx-auto max-w-5xl">
          <h1 className="text-3xl font-extrabold text-[#071A4D] md:text-4xl">Skill Tests</h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            Test your skills with 10 random questions in 15 minutes. You get your score, the right answers and explanations right after you submit.
          </p>

          {error && <p className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>}
          {loading && <p className="mt-8 text-slate-500">Loading tests...</p>}

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {tests.map((t) => {
              const info = INFO[t.category] || { icon: "\uD83D\uDCDD", about: "" };
              const disabled = t.available < 5;
              return (
                <article key={t.category} className="flex flex-col rounded-2xl border border-[#E1E9FA] bg-white p-5 shadow-sm">
                  <div className="flex items-start gap-4">
                    <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-[#EAF2FF] text-3xl">{info.icon}</div>
                    <div className="min-w-0">
                      <h2 className="text-xl font-bold text-[#071A4D]">{t.title} Test</h2>
                      <p className="text-sm text-slate-500">{info.about}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
                    <span className="rounded-full bg-[#EAF2FF] px-2.5 py-1 text-[#0B3FA8]">{t.questions} questions</span>
                    <span className="flex items-center gap-1 rounded-full bg-[#EAF2FF] px-2.5 py-1 text-[#0B3FA8]"><Clock size={12} /> {t.minutes} min</span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">Pass {t.passPercent}%</span>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <p className="text-sm text-slate-500">
                      {t.attempts > 0 ? (
                        <>Best score <b className={t.bestPercent >= t.passPercent ? "text-green-700" : "text-slate-800"}>{t.bestPercent}%</b> &bull; {t.attempts} {t.attempts === 1 ? "try" : "tries"}</>
                      ) : (
                        "Not attempted yet"
                      )}
                    </p>
                    {disabled ? (
                      <span className="text-sm text-slate-400">Coming soon</span>
                    ) : (
                      <Link
                        to={`/tests/${t.category}`}
                        className="rounded-xl bg-gradient-to-br from-[#2F80ED] to-[#0B3FA8] px-5 py-2.5 text-sm font-semibold text-white transition hover:shadow-lg active:scale-95"
                      >
                        {t.attempts > 0 ? "Try again" : "Start test"}
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {history.length > 0 && (
            <section className="mt-10">
              <h2 className="text-xl font-bold text-[#071A4D]">Your results</h2>
              <div className="mt-3 divide-y divide-[#EEF3F8] rounded-2xl border border-[#E1E9FA] bg-white shadow-sm">
                {history.map((h) => (
                  <Link key={h.id} to={`/tests/result/${h.id}`} className="flex items-center justify-between gap-3 px-5 py-4 transition hover:bg-[#F7FAFF]">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#071A4D]">{h.title} Test</p>
                      <p className="text-xs text-slate-400">{when(h.submittedAt)} &bull; {mmss(h.timeTakenSec)}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="font-bold text-[#071A4D]">{h.score}/{h.total}</span>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${h.passed ? "bg-green-100 text-green-800" : "bg-red-100 text-red-700"}`}>
                        {h.passed ? "Passed" : "Not passed"}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}