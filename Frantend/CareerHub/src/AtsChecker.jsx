import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle, CheckCircle2, FileText, Loader2, RotateCcw, ShieldCheck, Sparkles, Trash2, UploadCloud, XCircle,
} from "lucide-react";
import Navbar from "./Navbar.jsx";
import { analyzeResume, readResumeFile } from "./atsEngine.js";
import { saveMyResumeText } from "./myResume.js";

const MAX_SIZE = 5 * 1024 * 1024;

const scoreColor = (s) => (s >= 80 ? "#16A34A" : s >= 65 ? "#2F80ED" : s >= 50 ? "#F59E0B" : "#DC2626");

const LEVEL = {
  high: { label: "Fix first", cls: "bg-red-100 text-red-700" },
  medium: { label: "Improve", cls: "bg-amber-100 text-amber-700" },
  low: { label: "Nice to have", cls: "bg-blue-100 text-[#0B3FA8]" },
};

function ScoreRing({ score, label }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const color = scoreColor(score);
  return (
    <div className="relative h-36 w-36 shrink-0">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#E6EEFB" strokeWidth="10" />
        <circle
          cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (c * score) / 100}
          style={{ transition: "stroke-dashoffset .8s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-extrabold text-[#071A4D]">{score}</span>
        <span className="text-xs font-semibold" style={{ color }}>{label}</span>
      </div>
    </div>
  );
}

export default function AtsChecker() {
  const [resumeText, setResumeText] = useState(() => {
    // "Full ATS report" button of the Resume Builder sends the resume text here
    try {
      const pre = sessionStorage.getItem("ch_ats_prefill");
      if (pre) sessionStorage.removeItem("ch_ats_prefill");
      return pre || "";
    } catch {
      return "";
    }
  });
  const [jobDescription, setJobDescription] = useState("");
  const [meta, setMeta] = useState({ fileType: "text", name: "" });
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [savedForMatch, setSavedForMatch] = useState(false);
  const fileRef = useRef(null);
  const resultRef = useRef(null);

  const loadFile = async (file) => {
    if (!file) return;
    setError("");
    setResult(null);
    if (file.size > MAX_SIZE) {
      setError("File is too big. Please upload a file under 5 MB.");
      return;
    }
    setReading(true);
    try {
      const { text, fileType } = await readResumeFile(file);
      if (!text || text.trim().length < 30) {
        setError("We could not read any text from this file. It may be a scanned image. Try another file or paste the text.");
        setResumeText("");
      } else {
        setResumeText(text.trim());
        setMeta({ fileType, name: file.name });
      }
    } catch (e) {
      setError(e?.message || "Could not read this file. Please try another file or paste your resume text.");
    } finally {
      setReading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const check = () => {
    setError("");
    if (resumeText.trim().length < 60) {
      setError("Please upload your resume or paste at least a few lines of it.");
      return;
    }
    setResult(analyzeResume(resumeText, { jobDescription, fileType: meta.fileType }));
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };

  const reset = () => {
    setResumeText("");
    setJobDescription("");
    setMeta({ fileType: "text", name: "" });
    setResult(null);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    loadFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FB] text-slate-800">
      <Navbar />

      <main className="flex-1 px-4 md:px-10 py-8 md:py-12">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 text-center md:text-left">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#EAF2FF] px-4 py-1.5 text-sm font-semibold text-[#2F80ED]">
              <Sparkles size={16} /> Free tool
            </span>
            <h1 className="mt-3 text-3xl font-extrabold text-[#071A4D] md:text-4xl">Resume ATS Checker</h1>
            <p className="mt-2 max-w-2xl text-slate-600">
              Most companies use ATS software that rejects resumes before a person reads them. Check your resume, see your
              score and fix the problems in minutes.
            </p>
            <Link to="/resume-builder" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#2F80ED] hover:underline">
              <Sparkles size={15} /> No resume yet? Build one with our Resume Builder
            </Link>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* LEFT: input */}
            <section className="rounded-2xl border border-[#E1E9FA] bg-white p-5 md:p-6 shadow-sm">
              <h2 className="text-lg font-bold text-[#071A4D]">1. Your resume</h2>

              <div
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                onClick={() => fileRef.current?.click()}
                className={`mt-3 cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition ${
                  dragging ? "border-[#2F80ED] bg-[#EAF2FF]" : "border-[#C9DAF8] bg-[#F7FAFF] hover:border-[#2F80ED]"
                }`}
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.docx,.txt"
                  className="hidden"
                  onChange={(e) => loadFile(e.target.files?.[0])}
                />
                {reading ? (
                  <p className="flex items-center justify-center gap-2 font-semibold text-[#2F80ED]">
                    <Loader2 className="animate-spin" size={20} /> Reading your resume...
                  </p>
                ) : meta.name ? (
                  <p className="flex items-center justify-center gap-2 font-semibold text-[#0B3FA8]">
                    <FileText size={20} /> {meta.name}
                  </p>
                ) : (
                  <>
                    <UploadCloud className="mx-auto text-[#2F80ED]" size={34} />
                    <p className="mt-2 font-semibold text-[#071A4D]">Tap to upload or drop your resume here</p>
                    <p className="text-sm text-slate-500">PDF, DOCX or TXT (max 5 MB)</p>
                  </>
                )}
              </div>

              <p className="my-3 text-center text-sm text-slate-400">or paste your resume text</p>

              <textarea
                value={resumeText}
                onChange={(e) => { setResumeText(e.target.value); setMeta((m) => ({ ...m, fileType: m.name ? m.fileType : "text" })); }}
                rows={9}
                placeholder="Paste your resume text here..."
                className="w-full resize-y rounded-xl border border-[#D7E3FB] bg-white p-3 text-sm outline-none focus:border-[#2F80ED] focus:ring-2 focus:ring-[#2F80ED]/20"
              />

              <h2 className="mt-5 text-lg font-bold text-[#071A4D]">
                2. Job description <span className="text-sm font-normal text-slate-400">(optional, but better results)</span>
              </h2>
              <textarea
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                rows={5}
                placeholder="Paste the job description to see which keywords your resume is missing..."
                className="mt-2 w-full resize-y rounded-xl border border-[#D7E3FB] bg-white p-3 text-sm outline-none focus:border-[#2F80ED] focus:ring-2 focus:ring-[#2F80ED]/20"
              />

              {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={check}
                  disabled={reading}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-[#2F80ED] to-[#0B3FA8] px-6 font-semibold text-white transition hover:shadow-lg active:scale-95 disabled:opacity-60"
                >
                  <Sparkles size={18} /> Check my resume
                </button>
                {(resumeText || result) && (
                  <button
                    type="button"
                    onClick={reset}
                    className="flex h-12 items-center gap-2 rounded-xl border border-[#D7E3FB] px-4 font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    <Trash2 size={16} /> Clear
                  </button>
                )}
              </div>

              <p className="mt-4 flex items-start gap-2 text-xs text-slate-500">
                <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#2F80ED]" />
                Your resume is checked inside your browser. It is not uploaded or saved anywhere.
              </p>
            </section>

            {/* RIGHT: result */}
            <section ref={resultRef} className="scroll-mt-28">
              {!result ? (
                <div className="flex h-full min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#C9DAF8] bg-white/60 p-8 text-center">
                  <FileText size={44} className="text-[#9CC2F5]" />
                  <h3 className="mt-3 text-lg font-bold text-[#071A4D]">Your report will appear here</h3>
                  <ul className="mt-3 space-y-1 text-sm text-slate-500">
                    <li>ATS score out of 100</li>
                    <li>Missing sections and keywords</li>
                    <li>Simple steps to improve your resume</li>
                  </ul>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex flex-col items-center gap-5 rounded-2xl border border-[#E1E9FA] bg-white p-6 shadow-sm sm:flex-row">
                    <ScoreRing score={result.score} label={result.label} />
                    <div className="text-center sm:text-left">
                      <h3 className="text-xl font-bold text-[#071A4D]">
                        {result.score >= 80 ? "Great, your resume is ATS ready!" : result.score >= 65 ? "Good, a few fixes will make it strong" : result.score >= 50 ? "Average, fix the red points below" : "Your resume needs work"}
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        {result.stats.words} words, {result.stats.bullets} bullet points, {result.stats.metricLines} lines with numbers.
                      </p>
                      <button
                        type="button"
                        onClick={reset}
                        className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#2F80ED] hover:underline"
                      >
                        <RotateCcw size={14} /> Check another resume
                      </button>
                      <button
                        type="button"
                        onClick={() => setSavedForMatch(saveMyResumeText(resumeText))}
                        className="mt-2 block text-sm font-semibold text-[#2F80ED] hover:underline"
                      >
                        {savedForMatch ? "Saved. A match % now shows on every job" : "Use this resume for job match %"}
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#E1E9FA] bg-white p-6 shadow-sm">
                    <h3 className="font-bold text-[#071A4D]">Score breakdown</h3>
                    <div className="mt-4 space-y-5">
                      {result.categories.map((c) => {
                        const p = Math.round((c.score / c.max) * 100);
                        return (
                          <div key={c.id}>
                            <div className="flex items-center justify-between text-sm">
                              <span className="font-semibold">{c.label}</span>
                              <span className="font-semibold" style={{ color: scoreColor(p) }}>{c.score}/{c.max}</span>
                            </div>
                            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#E6EEFB]">
                              <div className="h-full rounded-full transition-all duration-700" style={{ width: `${p}%`, background: scoreColor(p) }} />
                            </div>
                            <ul className="mt-2 space-y-1">
                              {c.notes.map((n, i) => (
                                <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                                  {n.ok ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-green-600" /> : <XCircle size={16} className="mt-0.5 shrink-0 text-red-500" />}
                                  {n.text}
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#E1E9FA] bg-white p-6 shadow-sm">
                    <h3 className="font-bold text-[#071A4D]">
                      {result.keywords.source === "job" ? "Keywords from the job" : "Skills found in your resume"}
                    </h3>
                    {result.keywords.matched.length > 0 && (
                      <>
                        <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-green-700">Found</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {result.keywords.matched.map((k) => (
                            <span key={k} className="rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-800">{k}</span>
                          ))}
                        </div>
                      </>
                    )}
                    {result.keywords.missing.length > 0 && (
                      <>
                        <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-red-700">Missing (add if true for you)</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {result.keywords.missing.map((k) => (
                            <span key={k} className="rounded-full bg-red-100 px-3 py-1 text-sm font-medium text-red-700">{k}</span>
                          ))}
                        </div>
                      </>
                    )}
                    {result.keywords.matched.length === 0 && result.keywords.missing.length === 0 && (
                      <p className="mt-3 text-sm text-slate-500">No skills detected. Add a Skills section.</p>
                    )}
                  </div>

                  <div className="rounded-2xl border border-[#E1E9FA] bg-white p-6 shadow-sm">
                    <h3 className="font-bold text-[#071A4D]">How to improve</h3>
                    {result.tips.length === 0 ? (
                      <p className="mt-3 text-sm text-slate-500">Nothing to fix. Your resume looks great.</p>
                    ) : (
                      <ul className="mt-3 space-y-3">
                        {result.tips.map((t, i) => (
                          <li key={i} className="flex items-start gap-3 text-sm">
                            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-500" />
                            <div>
                              <span className={`mr-2 rounded-full px-2 py-0.5 text-[11px] font-bold ${LEVEL[t.level].cls}`}>{LEVEL[t.level].label}</span>
                              <span className="text-slate-700">{t.text}</span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="rounded-2xl bg-gradient-to-br from-[#2F80ED] to-[#0B3FA8] p-6 text-white">
                    <h3 className="text-lg font-bold">Resume ready? Find your next job.</h3>
                    <p className="mt-1 text-sm text-blue-100">Apply to jobs on CareerHub with your improved resume.</p>
                    <Link to="/jobs" className="mt-4 inline-block rounded-xl bg-white px-5 py-2.5 font-semibold text-[#0B3FA8] hover:shadow-lg">
                      Browse jobs
                    </Link>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}