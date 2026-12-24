import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Clock } from "lucide-react";
import Navbar from "./Navbar.jsx";
import { authJson } from "./Authfetch.js";

// Taking a test: intro -> questions with a timer -> submit -> result page.
// The server holds the questions, the clock and the answers key. Selected answers are also kept in
// sessionStorage, so a page refresh continues the same test with the same time left.

const LETTERS = ["A", "B", "C", "D"];
const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export default function TakeTest() {
  const { category } = useParams();
  const navigate = useNavigate();
  const loggedIn = !!localStorage.getItem("token");

  const [info, setInfo] = useState(null); // details of this test from /api/tests
  const [exam, setExam] = useState(null); // running test (questions)
  const [answers, setAnswers] = useState({});
  const [index, setIndex] = useState(0);
  const [left, setLeft] = useState(0);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const deadline = useRef(0);
  const sent = useRef(false);
  const autoTried = useRef(false);

  useEffect(() => {
    if (!loggedIn) return;
    authJson("/api/tests")
      .then((list) => setInfo((list || []).find((t) => t.category === category) || null))
      .catch((e) => setError(e.message || "Could not load the test."));
  }, [loggedIn, category]);

  const submit = useCallback(
    async (auto = false) => {
      if (!exam || sent.current) return;
      sent.current = true;
      setSubmitting(true);
      setError("");
      try {
        await authJson(`/api/tests/attempts/${exam.attemptId}/submit`, {
          method: "POST",
          body: JSON.stringify({ answers }),
        });
        sessionStorage.removeItem(`ch_test_${exam.attemptId}`);
        navigate(`/tests/result/${exam.attemptId}`, { replace: true });
      } catch (e) {
        sent.current = false;
        setSubmitting(false);
        setError(e.message || (auto ? "Time is over." : "Could not submit. Try again."));
      }
    },
    [exam, answers, navigate]
  );

  // countdown
  useEffect(() => {
    if (!exam) return undefined;
    const tick = () => {
      const s = Math.max(0, Math.round((deadline.current - Date.now()) / 1000));
      setLeft(s);
      if (s === 0 && !autoTried.current) {
        autoTried.current = true; // try the automatic submit once only
        submit(true);
      }
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [exam, submit]);

  // keep answers over a refresh
  useEffect(() => {
    if (!exam) return;
    try {
      sessionStorage.setItem(`ch_test_${exam.attemptId}`, JSON.stringify(answers));
    } catch {
      // storage blocked: the test still works
    }
  }, [answers, exam]);

  // warn before leaving a running test
  useEffect(() => {
    if (!exam || submitting) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [exam, submitting]);

  const start = async () => {
    setStarting(true);
    setError("");
    try {
      const data = await authJson(`/api/tests/${category}/start`, { method: "POST" });
      let saved = {};
      try {
        saved = JSON.parse(sessionStorage.getItem(`ch_test_${data.attemptId}`)) || {};
      } catch {
        saved = {};
      }
      deadline.current = Date.now() + data.remainingSec * 1000;
      sent.current = false;
      autoTried.current = false;
      setAnswers(saved);
      setIndex(0);
      setExam(data);
    } catch (e) {
      setError(e.message || "Could not start the test.");
    } finally {
      setStarting(false);
    }
  };

  const answered = useMemo(() => (exam ? exam.questions.filter((q) => answers[q.id] !== undefined).length : 0), [exam, answers]);

  if (!loggedIn) return <Navigate to="/login" replace />;

  const title = exam?.title || info?.title || category;

  // ---------------- intro ----------------
  if (!exam) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F3F6FB] text-slate-800">
        <Navbar />
        <main className="flex-1 px-4 py-10">
          <div className="mx-auto max-w-xl rounded-2xl border border-[#E1E9FA] bg-white p-6 shadow-sm md:p-8">
            <Link to="/tests" className="inline-flex items-center gap-1 text-sm font-semibold text-[#2F80ED] hover:underline">
              <ArrowLeft size={15} /> All tests
            </Link>
            <h1 className="mt-3 text-3xl font-extrabold text-[#071A4D]">{title} Test</h1>

            <ul className="mt-5 space-y-3 text-slate-700">
              <li>&bull; <b>{info?.questions ?? 10} questions</b>, one right answer each.</li>
              <li>&bull; <b>{info?.minutes ?? 15} minutes</b> in total. The timer cannot be paused.</li>
              <li>&bull; You pass with <b>{info?.passPercent ?? 60}%</b> or more.</li>
              <li>&bull; You can go back and change answers before you submit.</li>
              <li>&bull; When the time ends the test is submitted automatically.</li>
              <li>&bull; Refreshing the page continues the same test with the same time left.</li>
            </ul>

            {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

            <button
              type="button"
              onClick={start}
              disabled={starting || (info && info.available < 5)}
              className="mt-6 h-12 w-full rounded-xl bg-gradient-to-br from-[#2F80ED] to-[#0B3FA8] font-semibold text-white transition hover:shadow-lg active:scale-95 disabled:opacity-60"
            >
              {starting ? "Starting..." : "Start test"}
            </button>
          </div>
        </main>
      </div>
    );
  }

  // ---------------- running test ----------------
  const q = exam.questions[index];
  const last = index === exam.questions.length - 1;
  const urgent = left <= 60;

  const finish = () => {
    const open = exam.questions.length - answered;
    if (open > 0 && !window.confirm(`${open} question${open === 1 ? " is" : "s are"} not answered. Submit anyway?`)) return;
    submit(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FB] text-slate-800">
      <Navbar />
      <main className="flex-1 px-4 py-6 md:py-10">
        <div className="mx-auto max-w-3xl">
          <div className="sticky top-20 z-20 mb-4 rounded-2xl border border-[#E1E9FA] bg-white px-4 py-3 shadow-sm md:top-24">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-bold text-[#071A4D]">{title} Test</p>
                <p className="text-xs text-slate-500">Question {index + 1} of {exam.questions.length} &bull; {answered} answered</p>
              </div>
              <div className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 font-mono text-lg font-bold ${urgent ? "bg-red-100 text-red-700" : "bg-[#EAF2FF] text-[#0B3FA8]"}`}>
                <Clock size={18} /> {clock(left)}
              </div>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#E6EEFB]">
              <div className="h-full rounded-full bg-[#2F80ED] transition-all" style={{ width: `${((index + 1) / exam.questions.length) * 100}%` }} />
            </div>
          </div>

          <section className="rounded-2xl border border-[#E1E9FA] bg-white p-5 shadow-sm md:p-7">
            <h2 className="whitespace-pre-wrap text-lg font-bold leading-snug text-[#071A4D] md:text-xl">{q.text}</h2>

            <div className="mt-5 space-y-3">
              {q.options.map((opt, i) => {
                const chosen = answers[q.id] === i;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setAnswers((a) => ({ ...a, [q.id]: i }))}
                    className={`flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition active:scale-[.99] ${
                      chosen ? "border-[#2F80ED] bg-[#EAF2FF]" : "border-[#E1E9FA] hover:border-[#9CC2F5]"
                    }`}
                  >
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${chosen ? "bg-[#2F80ED] text-white" : "bg-[#EEF3F8] text-slate-600"}`}>
                      {LETTERS[i]}
                    </span>
                    <span className="break-words font-medium text-slate-800">{opt}</span>
                  </button>
                );
              })}
            </div>

            {answers[q.id] !== undefined && (
              <button
                type="button"
                onClick={() => setAnswers((a) => { const n = { ...a }; delete n[q.id]; return n; })}
                className="mt-3 text-sm font-semibold text-slate-500 hover:text-red-600"
              >
                Clear my answer
              </button>
            )}

            {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

            <div className="mt-6 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => setIndex((i) => i - 1)}
                className="flex h-11 items-center gap-2 rounded-xl border border-[#D7E3FB] px-4 font-semibold text-slate-600 disabled:opacity-40"
              >
                <ArrowLeft size={16} /> Previous
              </button>

              {last ? (
                <button
                  type="button"
                  onClick={finish}
                  disabled={submitting}
                  className="h-11 rounded-xl bg-green-600 px-6 font-semibold text-white transition hover:bg-green-700 active:scale-95 disabled:opacity-60"
                >
                  {submitting ? "Submitting..." : "Submit test"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIndex((i) => i + 1)}
                  className="flex h-11 items-center gap-2 rounded-xl bg-[#2F80ED] px-5 font-semibold text-white transition hover:bg-[#0B3FA8] active:scale-95"
                >
                  Next <ArrowRight size={16} />
                </button>
              )}
            </div>
          </section>

          <section className="mt-4 rounded-2xl border border-[#E1E9FA] bg-white p-4 shadow-sm">
            <div className="flex flex-wrap gap-2">
              {exam.questions.map((x, i) => {
                const done = answers[x.id] !== undefined;
                return (
                  <button
                    key={x.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Go to question ${i + 1}`}
                    className={`h-10 w-10 rounded-lg text-sm font-bold transition ${
                      i === index ? "ring-2 ring-[#071A4D] " : ""
                    }${done ? "bg-[#2F80ED] text-white" : "bg-[#EEF3F8] text-slate-600"}`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
            {!last && (
              <button type="button" onClick={finish} disabled={submitting} className="mt-4 text-sm font-semibold text-[#2F80ED] hover:underline">
                Submit now
              </button>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}