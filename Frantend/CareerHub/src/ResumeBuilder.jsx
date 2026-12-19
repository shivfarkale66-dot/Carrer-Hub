import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, Eye, FileCheck, Pencil, Plus, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import Navbar from "./Navbar.jsx";
import { analyzeResume } from "./atsEngine.js";
import {
  ACCENTS, TEMPLATES, emptyEducation, emptyExperience, emptyProject, emptyResume, improveBullets,
  renderResumeHtml, resumeToText, sampleResume, skillList, suggestSkills, suggestSummaries,
} from "./ResumeTemplates.jsx";

const DRAFT_KEY = "ch_resume_draft_v1";
const PAGE_W = 794; // A4 width at 96 dpi
const PAGE_H = 1123;

const inputCls =
  "w-full rounded-lg border border-[#D7E3FB] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2F80ED] focus:ring-2 focus:ring-[#2F80ED]/20";

const scoreColor = (s) => (s >= 80 ? "#16A34A" : s >= 65 ? "#2F80ED" : s >= 50 ? "#F59E0B" : "#DC2626");

const loadDraft = () => {
  let draft = null;
  try {
    draft = JSON.parse(localStorage.getItem(DRAFT_KEY));
  } catch {
    draft = null;
  }
  const data = draft?.data ? { ...emptyResume(), ...draft.data } : emptyResume();
  if (!data.personal.fullName && !data.personal.email) {
    try {
      const user = JSON.parse(localStorage.getItem("loggedInUser"));
      if (user) data.personal = { ...data.personal, fullName: user.fullName || "", email: user.gmail || "" };
    } catch {
      // not logged in
    }
  }
  return { data, template: draft?.template || "classic", accent: draft?.accent || ACCENTS[0] };
};

function Card({ title, hint, action, children }) {
  return (
    <section className="rounded-2xl border border-[#E1E9FA] bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#071A4D]">{title}</h2>
          {hint && <p className="text-xs text-slate-500">{hint}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Field({ label, value, onChange, placeholder, type = "text", className = "" }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-semibold text-slate-600">{label}</span>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={inputCls} />
    </label>
  );
}

function SmallButton({ onClick, children, danger, primary }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition active:scale-95 ${
        danger
          ? "text-red-600 hover:bg-red-50"
          : primary
          ? "bg-[#2F80ED] text-white hover:bg-[#0B3FA8]"
          : "bg-[#EAF2FF] text-[#0B3FA8] hover:bg-[#D7E7FF]"
      }`}
    >
      {children}
    </button>
  );
}

function MiniRing({ score }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const color = scoreColor(score);
  return (
    <div className="relative h-24 w-24 shrink-0">
      <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" stroke="#E6EEFB" strokeWidth="8" />
        <circle
          cx="40" cy="40" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (c * score) / 100} style={{ transition: "stroke-dashoffset .6s ease" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-2xl font-extrabold text-[#071A4D]">{score}</div>
    </div>
  );
}

export default function ResumeBuilder() {
  const navigate = useNavigate();
  const initial = useMemo(loadDraft, []);
  const [data, setData] = useState(initial.data);
  const [template, setTemplate] = useState(initial.template);
  const [accent, setAccent] = useState(initial.accent);
  const [tab, setTab] = useState("edit"); // phone: "edit" | "preview"
  const [toast, setToast] = useState("");
  const [showSummaries, setShowSummaries] = useState(false);

  // preview and score follow the form after a short pause, so typing stays smooth
  const [shown, setShown] = useState(initial.data);
  useEffect(() => {
    const t = setTimeout(() => setShown(data), 250);
    return () => clearTimeout(t);
  }, [data]);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ data, template, accent }));
      } catch {
        // storage full or blocked: the builder still works
      }
    }, 500);
    return () => clearTimeout(t);
  }, [data, template, accent]);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(""), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const html = useMemo(() => renderResumeHtml(shown, template, accent), [shown, template, accent]);
  const result = useMemo(() => analyzeResume(resumeToText(shown), { fileType: "pdf" }), [shown]);

  // ----- preview scaling -----
  const boxRef = useRef(null);
  const frameRef = useRef(null);
  const printRef = useRef(null);
  const [scale, setScale] = useState(0.6);
  const [frameH, setFrameH] = useState(PAGE_H);

  useEffect(() => {
    const el = boxRef.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth > 0) setScale(Math.min(1, el.clientWidth / PAGE_W));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [tab]);

  const onFrameLoad = () => {
    const doc = frameRef.current?.contentDocument;
    if (doc) setFrameH(Math.max(PAGE_H, doc.documentElement.scrollHeight));
  };

  useEffect(() => {
    if (tab !== "preview") return undefined;
    const t = setTimeout(onFrameLoad, 150);
    return () => clearTimeout(t);
  }, [tab]);

  const pages = Math.max(1, Math.ceil((frameH - 6) / PAGE_H));

  // ----- editing helpers -----
  const setPersonal = (k, v) => setData((d) => ({ ...d, personal: { ...d.personal, [k]: v } }));
  const setMeta = (k, v) => setData((d) => ({ ...d, meta: { ...d.meta, [k]: v } }));
  const setItem = (key, i, field, v) =>
    setData((d) => ({ ...d, [key]: d[key].map((it, idx) => (idx === i ? { ...it, [field]: v } : it)) }));
  const addItem = (key, make) => setData((d) => ({ ...d, [key]: [...d[key], make()] }));
  const removeItem = (key, i) => setData((d) => ({ ...d, [key]: d[key].filter((_, idx) => idx !== i) }));

  const improve = (key, i) => {
    const res = improveBullets(data[key][i].bullets);
    if (!res.total) {
      setToast("Write a few points first, then press Improve wording.");
      return;
    }
    setItem(key, i, "bullets", res.text);
    setToast(
      `${res.changed} point${res.changed === 1 ? "" : "s"} reworded.` +
        (res.noNumbers ? ` ${res.noNumbers} line${res.noNumbers === 1 ? " has" : "s have"} no numbers. Add results like "30%" or "500+ users".` : " Nice, your points have numbers.")
    );
  };

  const addSkill = (s) => {
    const list = skillList(data.skills);
    if (list.some((x) => x.toLowerCase() === s.toLowerCase())) return;
    setData((d) => ({ ...d, skills: [...list, s].join(", ") }));
  };

  const skillIdeas = useMemo(() => {
    const have = skillList(data.skills).map((s) => s.toLowerCase());
    return suggestSkills(data.personal.role).filter((s) => !have.includes(s.toLowerCase())).slice(0, 10);
  }, [data.skills, data.personal.role]);

  const summaries = useMemo(() => suggestSummaries(data), [data]);

  const loadSample = () => {
    setData(sampleResume());
    setShown(sampleResume());
    setToast("Sample resume loaded. Replace it with your own details.");
  };

  const reset = () => {
    if (!window.confirm("Clear everything and start a new resume?")) return;
    setData(emptyResume());
    setShown(emptyResume());
    localStorage.removeItem(DRAFT_KEY);
  };

  const printNow = () => {
    const w = printRef.current?.contentWindow;
    if (!w) return;
    const old = document.title;
    document.title = `${data.personal.fullName || "Resume"} - Resume`;
    w.focus();
    w.print();
    setTimeout(() => {
      document.title = old;
    }, 1500);
  };

  const download = () => {
    if (!data.personal.fullName.trim()) {
      setToast("Add your name first, then download.");
      return;
    }
    if (shown !== data) {
      setShown(data);
      setTimeout(printNow, 450);
    } else {
      printNow();
    }
    setToast('In the print window choose "Save as PDF" as the printer. Keep margins on "None" if asked.');
  };

  const fullReport = () => {
    try {
      sessionStorage.setItem("ch_ats_prefill", resumeToText(data));
    } catch {
      // too big or blocked
    }
    navigate("/ats-checker");
  };

  const fresher = data.meta.level === "fresher";

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FB] text-slate-800">
      <Navbar />

      <main className="flex-1 px-4 py-6 md:px-8 md:py-10">
        <div className="mx-auto max-w-7xl">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-[#EAF2FF] px-4 py-1.5 text-sm font-semibold text-[#2F80ED]">
                <Sparkles size={16} /> Free resume builder
              </span>
              <h1 className="mt-2 text-3xl font-extrabold text-[#071A4D]">AI Resume Builder</h1>
              <p className="text-slate-600">Fill the form, pick a template and download a professional PDF with a live score.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <SmallButton onClick={loadSample}>
                <FileCheck size={16} /> Load sample
              </SmallButton>
              <SmallButton onClick={reset} danger>
                <RotateCcw size={16} /> Reset
              </SmallButton>
              <button
                type="button"
                onClick={download}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-gradient-to-br from-[#2F80ED] to-[#0B3FA8] px-5 font-semibold text-white transition hover:shadow-lg active:scale-95"
              >
                <Download size={18} /> Download PDF
              </button>
            </div>
          </div>

          {toast && <p className="mb-4 rounded-lg border border-[#BFD9FF] bg-[#EAF2FF] px-4 py-2.5 text-sm text-[#0B3FA8]">{toast}</p>}

          {/* phone: switch between form and preview */}
          <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-white p-1 shadow-sm lg:hidden">
            {[["edit", "Edit", Pencil], ["preview", "Preview & score", Eye]].map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`flex h-10 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition ${
                  tab === key ? "bg-[#2F80ED] text-white" : "text-slate-600"
                }`}
              >
                <Icon size={16} /> {label}
              </button>
            ))}
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)]">
            {/* ---------------- EDITOR ---------------- */}
            <div className={`space-y-5 ${tab === "edit" ? "block" : "hidden"} lg:block`}>
              <Card title="Template & colour">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {TEMPLATES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTemplate(t.id)}
                      className={`rounded-xl border-2 p-3 text-left transition ${
                        template === t.id ? "border-[#2F80ED] bg-[#EAF2FF]" : "border-[#E1E9FA] hover:border-[#9CC2F5]"
                      }`}
                    >
                      <p className="font-semibold text-[#071A4D]">{t.name}</p>
                      <p className="text-xs text-slate-500">{t.note}</p>
                    </button>
                  ))}
                </div>
                <div className="mt-4 flex items-center gap-3">
                  <span className="text-sm font-semibold text-slate-600">Colour</span>
                  {ACCENTS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Colour ${c}`}
                      onClick={() => setAccent(c)}
                      className={`h-8 w-8 rounded-full border-2 transition ${accent === c ? "scale-110 border-[#071A4D]" : "border-white shadow"}`}
                      style={{ background: c }}
                    />
                  ))}
                </div>
              </Card>

              <Card title="Personal details">
                <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-[#EEF3F8] p-1">
                  {[["fresher", "I'm a fresher"], ["experienced", "I have experience"]].map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setMeta("level", k)}
                      className={`h-9 rounded-lg text-sm font-semibold transition ${data.meta.level === k ? "bg-white text-[#2F80ED] shadow" : "text-slate-500"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Full name" value={data.personal.fullName} onChange={(v) => setPersonal("fullName", v)} placeholder="Rahul Sharma" />
                  <Field label="Job title you want" value={data.personal.role} onChange={(v) => setPersonal("role", v)} placeholder="Java Full Stack Developer" />
                  <Field label="Email" type="email" value={data.personal.email} onChange={(v) => setPersonal("email", v)} placeholder="you@gmail.com" />
                  <Field label="Phone" value={data.personal.phone} onChange={(v) => setPersonal("phone", v)} placeholder="+91 98765 43210" />
                  <Field label="City, State" value={data.personal.location} onChange={(v) => setPersonal("location", v)} placeholder="Bhopal, Madhya Pradesh" />
                  {!fresher && <Field label="Years of experience" value={data.meta.years} onChange={(v) => setMeta("years", v)} placeholder="3 years" />}
                  <Field label="LinkedIn" value={data.personal.linkedin} onChange={(v) => setPersonal("linkedin", v)} placeholder="linkedin.com/in/yourname" />
                  <Field label="GitHub" value={data.personal.github} onChange={(v) => setPersonal("github", v)} placeholder="github.com/yourname" />
                  <Field label="Portfolio / website" value={data.personal.website} onChange={(v) => setPersonal("website", v)} placeholder="yourname.dev" className="sm:col-span-2" />
                </div>
              </Card>

              <Card
                title="Summary"
                hint="2-3 lines about who you are"
                action={<SmallButton onClick={() => setShowSummaries((s) => !s)}><Sparkles size={15} /> Suggest</SmallButton>}
              >
                <textarea
                  rows={4}
                  value={data.summary}
                  onChange={(e) => setData((d) => ({ ...d, summary: e.target.value }))}
                  placeholder="Motivated Java developer with hands-on project experience..."
                  className={inputCls}
                />
                {showSummaries && (
                  <div className="mt-3 space-y-2">
                    <p className="text-xs text-slate-500">Tap one to use it. Add your job title and skills first for better suggestions.</p>
                    {summaries.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          setData((d) => ({ ...d, summary: s }));
                          setShowSummaries(false);
                        }}
                        className="block w-full rounded-lg border border-[#D7E3FB] bg-[#F7FAFF] p-3 text-left text-sm text-slate-700 hover:border-[#2F80ED]"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </Card>

              <Card
                title={fresher ? "Internships & experience" : "Work experience"}
                hint={fresher ? "Optional for freshers" : "Latest job first"}
                action={<SmallButton onClick={() => addItem("experience", emptyExperience)}><Plus size={15} /> Add</SmallButton>}
              >
                {data.experience.length === 0 && <p className="text-sm text-slate-500">No experience added yet. Press Add if you have an internship or job.</p>}
                <div className="space-y-5">
                  {data.experience.map((e, i) => (
                    <div key={i} className="rounded-xl border border-[#E1E9FA] bg-[#FBFCFF] p-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Job title" value={e.title} onChange={(v) => setItem("experience", i, "title", v)} placeholder="Java Developer Intern" />
                        <Field label="Company" value={e.company} onChange={(v) => setItem("experience", i, "company", v)} placeholder="TechSoft Solutions" />
                        <Field label="Location" value={e.location} onChange={(v) => setItem("experience", i, "location", v)} placeholder="Bhopal" />
                        <div className="grid grid-cols-2 gap-3">
                          <Field label="Start" value={e.start} onChange={(v) => setItem("experience", i, "start", v)} placeholder="Jun 2025" />
                          <Field label="End" value={e.end} onChange={(v) => setItem("experience", i, "end", v)} placeholder="Present" />
                        </div>
                      </div>
                      <label className="mt-3 block">
                        <span className="mb-1 block text-xs font-semibold text-slate-600">What you did (one point per line)</span>
                        <textarea
                          rows={4}
                          value={e.bullets}
                          onChange={(ev) => setItem("experience", i, "bullets", ev.target.value)}
                          placeholder={"Developed 12 REST APIs used by 500+ users\nReduced page load time by 30%"}
                          className={inputCls}
                        />
                      </label>
                      <div className="mt-2 flex justify-between">
                        <SmallButton onClick={() => improve("experience", i)}><Sparkles size={15} /> Improve wording</SmallButton>
                        <SmallButton onClick={() => removeItem("experience", i)} danger><Trash2 size={15} /> Remove</SmallButton>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card
                title="Projects"
                hint="Very important for freshers"
                action={<SmallButton onClick={() => addItem("projects", emptyProject)}><Plus size={15} /> Add</SmallButton>}
              >
                <div className="space-y-5">
                  {data.projects.map((p, i) => (
                    <div key={i} className="rounded-xl border border-[#E1E9FA] bg-[#FBFCFF] p-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Project name" value={p.name} onChange={(v) => setItem("projects", i, "name", v)} placeholder="CareerHub Job Portal" />
                        <Field label="Technologies" value={p.tech} onChange={(v) => setItem("projects", i, "tech", v)} placeholder="Spring Boot, React, MySQL" />
                        <Field label="Link (optional)" value={p.link} onChange={(v) => setItem("projects", i, "link", v)} placeholder="github.com/you/project" className="sm:col-span-2" />
                      </div>
                      <label className="mt-3 block">
                        <span className="mb-1 block text-xs font-semibold text-slate-600">What you built (one point per line)</span>
                        <textarea
                          rows={4}
                          value={p.bullets}
                          onChange={(ev) => setItem("projects", i, "bullets", ev.target.value)}
                          placeholder={"Built a job portal with 25 pages and JWT login\nDeployed on Render and Vercel"}
                          className={inputCls}
                        />
                      </label>
                      <div className="mt-2 flex justify-between">
                        <SmallButton onClick={() => improve("projects", i)}><Sparkles size={15} /> Improve wording</SmallButton>
                        <SmallButton onClick={() => removeItem("projects", i)} danger><Trash2 size={15} /> Remove</SmallButton>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card
                title="Education"
                action={<SmallButton onClick={() => addItem("education", emptyEducation)}><Plus size={15} /> Add</SmallButton>}
              >
                <div className="space-y-5">
                  {data.education.map((e, i) => (
                    <div key={i} className="rounded-xl border border-[#E1E9FA] bg-[#FBFCFF] p-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Degree" value={e.degree} onChange={(v) => setItem("education", i, "degree", v)} placeholder="B.Tech in Computer Science" />
                        <Field label="College / School" value={e.school} onChange={(v) => setItem("education", i, "school", v)} placeholder="RGPV University, Bhopal" />
                        <Field label="Years" value={e.year} onChange={(v) => setItem("education", i, "year", v)} placeholder="2022 - 2026" />
                        <Field label="Marks (optional)" value={e.score} onChange={(v) => setItem("education", i, "score", v)} placeholder="CGPA 8.2" />
                      </div>
                      {data.education.length > 1 && (
                        <div className="mt-2 text-right">
                          <SmallButton onClick={() => removeItem("education", i)} danger><Trash2 size={15} /> Remove</SmallButton>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </Card>

              <Card title="Skills" hint="Separate with commas">
                <textarea
                  rows={3}
                  value={data.skills}
                  onChange={(e) => setData((d) => ({ ...d, skills: e.target.value }))}
                  placeholder="Java, Spring Boot, React, MySQL, Git"
                  className={inputCls}
                />
                {skillIdeas.length > 0 && (
                  <>
                    <p className="mt-3 text-xs font-semibold text-slate-500">
                      Suggested for {data.personal.role.trim() || "your role"} (tap to add)
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {skillIdeas.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => addSkill(s)}
                          className="rounded-full bg-[#EAF2FF] px-3 py-1 text-sm font-medium text-[#0B3FA8] transition hover:bg-[#2F80ED] hover:text-white"
                        >
                          + {s}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </Card>

              <Card title="Certifications & achievements" hint="One per line (optional)">
                <textarea
                  rows={3}
                  value={data.certifications}
                  onChange={(e) => setData((d) => ({ ...d, certifications: e.target.value }))}
                  placeholder={"AWS Cloud Practitioner, 2025\nWinner, College Hackathon, 2024"}
                  className={inputCls}
                />
              </Card>
            </div>

            {/* ---------------- PREVIEW + SCORE ---------------- */}
            <div className={`space-y-5 lg:sticky lg:top-28 ${tab === "preview" ? "block" : "hidden"} lg:block`}>
              <section className="rounded-2xl border border-[#E1E9FA] bg-white p-5 shadow-sm">
                <div className="flex items-center gap-4">
                  <MiniRing score={result.score} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-500">Resume score</p>
                    <p className="text-xl font-extrabold" style={{ color: scoreColor(result.score) }}>{result.label}</p>
                    <button type="button" onClick={fullReport} className="mt-1 text-sm font-semibold text-[#2F80ED] hover:underline">
                      Full ATS report
                    </button>
                  </div>
                </div>
                {result.tips.length > 0 && (
                  <ul className="mt-4 space-y-2 border-t border-[#EEF3F8] pt-3">
                    {result.tips.slice(0, 3).map((t, i) => (
                      <li key={i} className="flex gap-2 text-sm text-slate-600">
                        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${t.level === "high" ? "bg-red-500" : t.level === "medium" ? "bg-amber-500" : "bg-[#2F80ED]"}`} />
                        {t.text}
                      </li>
                    ))}
                  </ul>
                )}
                {pages > 1 && (
                  <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
                    Your resume is {pages} pages. Freshers should keep it to 1 page.
                  </p>
                )}
              </section>

              <section className="rounded-2xl border border-[#E1E9FA] bg-[#E9EFF9] p-3 shadow-sm">
                <div ref={boxRef} className="w-full overflow-hidden rounded-lg bg-white shadow" style={{ height: frameH * scale }}>
                  <iframe
                    ref={frameRef}
                    title="Resume preview"
                    srcDoc={html}
                    onLoad={onFrameLoad}
                    scrolling="no"
                    style={{ width: PAGE_W, height: frameH, border: 0, transform: `scale(${scale})`, transformOrigin: "top left", display: "block" }}
                  />
                </div>
                <button
                  type="button"
                  onClick={download}
                  className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-[#2F80ED] to-[#0B3FA8] font-semibold text-white transition hover:shadow-lg active:scale-95"
                >
                  <Download size={18} /> Download PDF
                </button>
              </section>
            </div>
          </div>
        </div>
      </main>

      {/* hidden copy used only for printing */}
      <iframe
        ref={printRef}
        title="Resume print"
        srcDoc={html}
        aria-hidden="true"
        tabIndex={-1}
        style={{ position: "fixed", left: -10000, top: 0, width: PAGE_W, height: PAGE_H, border: 0 }}
      />
    </div>
  );
}