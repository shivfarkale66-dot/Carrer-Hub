import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { keywordMatch } from "./atsEngine.js";
import { getMyResumeText } from "./myResume.js";

// "78% match" pill for a job card. Uses the resume saved in this browser (see myResume.js).
// Shows nothing when there is no resume or the job has too little text to compare.

function useMyResume() {
  const [text, setText] = useState(getMyResumeText);
  useEffect(() => {
    const refresh = () => setText(getMyResumeText());
    window.addEventListener("my-resume-change", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("my-resume-change", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  return text;
}

export default function MatchBadge({ title, text }) {
  const resume = useMyResume();
  const m = useMemo(() => keywordMatch(resume, text, title), [resume, text, title]);
  if (!m) return null;

  const tone = m.percent >= 70 ? "bg-green-100 text-green-800" : m.percent >= 40 ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600";
  const tip = `You have: ${m.matched.join(", ") || "none"}.${m.missing.length ? ` Missing: ${m.missing.slice(0, 8).join(", ")}.` : ""}`;

  return (
    <span title={tip} className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${tone}`}>
      {m.percent}% match
    </span>
  );
}

// One line shown above job lists when we do not have a resume yet
export function MatchHint() {
  const resume = useMyResume();
  if (resume) return null;
  return (
    <p className="mb-4 rounded-xl border border-[#D7E3FB] bg-[#F7FAFF] px-4 py-3 text-sm text-slate-600">
      See how well you match each job.{" "}
      <Link to="/resume-builder" className="font-semibold text-[#0F5CFF] hover:underline">Build your resume</Link> or{" "}
      <Link to="/ats-checker" className="font-semibold text-[#0F5CFF] hover:underline">check an existing one</Link> and a match % will appear on every job.
    </p>
  );
}