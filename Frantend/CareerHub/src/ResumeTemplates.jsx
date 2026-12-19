// Resume Builder logic: data shape, 4 templates (HTML for preview + PDF print), plain-text export for
// the ATS score, and small "smart writing" helpers. No libraries, works fully in the browser.

export const TEMPLATES = [
  { id: "classic", name: "Classic", note: "Most ATS friendly" },
  { id: "modern", name: "Modern", note: "Colour header" },
  { id: "minimal", name: "Minimal", note: "Clean and simple" },
  { id: "sidebar", name: "Sidebar", note: "Designed look" },
];

export const ACCENTS = ["#2F80ED", "#0B3FA8", "#0F766E", "#7C3AED", "#BE123C", "#334155"];

export const emptyResume = () => ({
  meta: { level: "fresher", years: "" },
  personal: { fullName: "", role: "", email: "", phone: "", location: "", linkedin: "", github: "", website: "" },
  summary: "",
  education: [{ degree: "", school: "", year: "", score: "" }],
  experience: [],
  projects: [{ name: "", tech: "", link: "", bullets: "" }],
  skills: "",
  certifications: "",
});

export const emptyExperience = () => ({ title: "", company: "", location: "", start: "", end: "", bullets: "" });
export const emptyProject = () => ({ name: "", tech: "", link: "", bullets: "" });
export const emptyEducation = () => ({ degree: "", school: "", year: "", score: "" });

export const sampleResume = () => ({
  meta: { level: "fresher", years: "" },
  personal: {
    fullName: "Rahul Sharma", role: "Java Full Stack Developer", email: "rahul.sharma@gmail.com", phone: "+91 98765 43210",
    location: "Bhopal, Madhya Pradesh", linkedin: "linkedin.com/in/rahulsharma", github: "github.com/rahulsharma", website: "",
  },
  summary:
    "Motivated Java full stack developer fresher with hands-on project experience in Spring Boot, React and MySQL. Quick learner who writes clean code and enjoys solving real problems.",
  education: [{ degree: "B.Tech in Computer Science", school: "RGPV University, Bhopal", year: "2022 - 2026", score: "CGPA 8.2" }],
  experience: [
    {
      title: "Java Developer Intern", company: "TechSoft Solutions", location: "Bhopal", start: "Jun 2025", end: "Aug 2025",
      bullets:
        "Developed 12 REST APIs using Spring Boot and MySQL used by 500+ users\nReduced API response time by 35% by adding Redis caching\nCollaborated with 4 developers in an Agile team using Git and Jira",
    },
  ],
  projects: [
    {
      name: "CareerHub Job Portal", tech: "Spring Boot, React, MySQL, Docker", link: "github.com/rahulsharma/careerhub",
      bullets:
        "Built a job portal with 25 pages, JWT login and an admin panel\nImplemented live chat, email verification and video interviews\nDeployed the app on Render and Vercel with a cloud MySQL database",
    },
  ],
  skills: "Java, Spring Boot, Hibernate, React, JavaScript, HTML, CSS, MySQL, Git, Docker, REST API, Data Structures, OOP, Communication, Teamwork",
  certifications: "AWS Cloud Practitioner, 2025\nJava Programming Masterclass, Udemy, 2024",
});

// ---------- helpers ----------
const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const lines = (text) =>
  String(text || "")
    .split("\n")
    .map((l) => l.replace(/^[\s•\-*▪●·–]+/, "").trim())
    .filter(Boolean);

export const skillList = (text) =>
  String(text || "")
    .split(/[,\n;]/)
    .map((s) => s.trim())
    .filter(Boolean);

const dates = (start, end) => {
  if (!start && !end) return "";
  return `${start || ""}${start ? " - " : ""}${end || (start ? "Present" : "")}`;
};

const hasEntry = (obj) => Object.values(obj).some((v) => String(v || "").trim());

const urlText = (u) => String(u || "").replace(/^https?:\/\//i, "").replace(/\/$/, "");

function contactItems(p) {
  return [p.email, p.phone, p.location, urlText(p.linkedin), urlText(p.github), urlText(p.website)].filter(Boolean);
}

// ---------- plain text (used for the resume score and the ATS page) ----------
export function resumeToText(d) {
  const out = [];
  const p = d.personal;
  if (p.fullName) out.push(p.fullName);
  if (p.role) out.push(p.role);
  const c = contactItems(p);
  if (c.length) out.push(c.join(" | "));
  if (d.summary.trim()) out.push("", "SUMMARY", d.summary.trim());

  const exp = d.experience.filter(hasEntry);
  if (exp.length) {
    out.push("", "EXPERIENCE");
    exp.forEach((e) => {
      out.push([e.title, e.company, e.location].filter(Boolean).join(", ") + (dates(e.start, e.end) ? `   ${dates(e.start, e.end)}` : ""));
      lines(e.bullets).forEach((b) => out.push(`• ${b}`));
    });
  }
  const pro = d.projects.filter(hasEntry);
  if (pro.length) {
    out.push("", "PROJECTS");
    pro.forEach((x) => {
      out.push([x.name, x.tech].filter(Boolean).join(" - "));
      lines(x.bullets).forEach((b) => out.push(`• ${b}`));
    });
  }
  const edu = d.education.filter(hasEntry);
  if (edu.length) {
    out.push("", "EDUCATION");
    edu.forEach((e) => out.push([e.degree, e.school, e.year, e.score].filter(Boolean).join(", ")));
  }
  const skills = skillList(d.skills);
  if (skills.length) out.push("", "SKILLS", skills.join(", "));
  const certs = lines(d.certifications);
  if (certs.length) out.push("", "CERTIFICATIONS", ...certs);
  return out.join("\n");
}

// ---------- writing helpers ("AI" suggestions that work offline) ----------
const WEAK_STARTS = [
  [/^(i\s+)?(was\s+|were\s+)?responsible\s+for\s+/i, "Managed "],
  [/^(i\s+)?(am|was)\s+working\s+on\s+/i, "Developed "],
  [/^(i\s+)?worked\s+(on|with)\s+/i, "Developed "],
  [/^(i\s+)?(was\s+)?involved\s+in\s+/i, "Contributed to "],
  [/^(i\s+)?helped\s+(with|in|to)\s+/i, "Supported "],
  [/^(i\s+)?(was\s+)?part\s+of\s+/i, "Collaborated on "],
  [/^(i\s+)?(have\s+)?made\s+/i, "Built "],
  [/^(i\s+)?(have\s+)?did\s+/i, "Completed "],
  [/^(i\s+)?(have\s+)?used\s+/i, "Utilized "],
  [/^(i\s+)?(have\s+)?created\s+/i, "Created "],
  [/^(i\s+)?(have\s+)?learned\s+/i, "Learned "],
  [/^i\s+/i, ""],
];

const GERUND_TO_PAST = {
  managing: "Managed", developing: "Developed", testing: "Tested", handling: "Handled", maintaining: "Maintained",
  creating: "Created", designing: "Designed", building: "Built", writing: "Wrote", leading: "Led",
  implementing: "Implemented", supporting: "Supported", preparing: "Prepared", coordinating: "Coordinated",
  monitoring: "Monitored", analyzing: "Analyzed", analysing: "Analyzed", deploying: "Deployed", fixing: "Fixed",
  planning: "Planned", training: "Trained", organizing: "Organized", organising: "Organized", reviewing: "Reviewed",
  updating: "Updated", improving: "Improved", resolving: "Resolved", processing: "Processed", maintaning: "Maintained",
};

export function improveBullets(text) {
  let changed = 0;
  let noNumbers = 0;
  const result = lines(text).map((line) => {
    let out = line;
    for (const [re, rep] of WEAK_STARTS) {
      if (re.test(out)) {
        const rest = out.replace(re, "");
        const first = rest.split(/\s+/)[0].toLowerCase();
        // "responsible for managing X" -> "Managed X" (not "Managed managing X")
        out = rep && GERUND_TO_PAST[first] && rest.trim().split(/\s+/).length > 1 ? `${GERUND_TO_PAST[first]} ${rest.slice(first.length).trim()}` : `${rep}${rest}`;
        break;
      }
    }
    out = out.replace(/\bmy\b/gi, "the").replace(/\s{2,}/g, " ").trim();
    out = out.charAt(0).toUpperCase() + out.slice(1);
    if (out !== line) changed += 1;
    if (!/\d/.test(out)) noNumbers += 1;
    return out;
  });
  return { text: result.join("\n"), changed, noNumbers, total: result.length };
}

const ROLE_SKILLS = [
  [/full\s*stack/, ["Java", "Spring Boot", "React", "JavaScript", "HTML", "CSS", "MySQL", "REST API", "Git", "Docker", "Hibernate", "Tailwind CSS"]],
  [/java|spring|backend|back end/, ["Java", "Spring Boot", "Hibernate", "REST API", "MySQL", "Microservices", "JUnit", "Maven", "Git", "Docker", "Data Structures", "OOP"]],
  [/react|frontend|front end|web dev|ui dev/, ["React", "JavaScript", "TypeScript", "HTML", "CSS", "Tailwind CSS", "Redux", "REST API", "Git", "Responsive Design"]],
  [/python|data|machine|ml|analyst|ai/, ["Python", "SQL", "Pandas", "NumPy", "Machine Learning", "Power BI", "Excel", "Data Analysis", "Scikit-learn", "Statistics"]],
  [/android|mobile|flutter|ios/, ["Kotlin", "Java", "Flutter", "Android Studio", "Firebase", "REST API", "Git", "UI Design"]],
  [/design|ui|ux|graphic/, ["Figma", "Adobe XD", "Photoshop", "Wireframing", "Prototyping", "User Research", "Typography"]],
  [/market|seo|content|social/, ["SEO", "Digital Marketing", "Content Writing", "Social Media Marketing", "Google Analytics", "Canva", "Email Marketing"]],
  [/account|finance|tally|audit/, ["Tally", "GST", "MS Excel", "Accounting", "Bookkeeping", "Taxation", "Financial Reporting"]],
  [/sales|business dev|bpo|customer|support/, ["Communication", "Lead Generation", "CRM", "Negotiation", "Customer Service", "Cold Calling", "Presentation"]],
  [/hr|recruit|talent/, ["Recruitment", "Interviewing", "Onboarding", "Communication", "MS Excel", "HR Policies", "Payroll"]],
];
const GENERIC_SKILLS = ["Communication", "Teamwork", "Problem Solving", "Time Management", "MS Office", "Leadership"];

export function suggestSkills(role) {
  const r = String(role || "").toLowerCase();
  for (const [re, list] of ROLE_SKILLS) if (re.test(r)) return list;
  return GENERIC_SKILLS;
}

export function suggestSummaries(d) {
  const role = d.personal.role.trim() || "professional";
  const sk = skillList(d.skills);
  const top = sk.slice(0, 3);
  const skillText = top.length >= 2 ? `${top.slice(0, -1).join(", ")} and ${top[top.length - 1]}` : top[0] || "modern tools and technologies";
  const years = String(d.meta.years || "").trim();

  if (d.meta.level === "fresher") {
    return [
      `Motivated ${role} fresher with hands-on project experience in ${skillText}. Quick learner who writes clean code and enjoys solving real problems.`,
      `Fresh graduate looking for a ${role} role where I can apply my skills in ${skillText} and grow with a good team.`,
      `Enthusiastic ${role} with strong fundamentals and practical projects in ${skillText}. Eager to learn, contribute and deliver quality work from day one.`,
    ];
  }
  const exp = years ? `${years} of experience` : "solid experience";
  return [
    `${role} with ${exp} delivering reliable work using ${skillText}. Strong problem solver who collaborates well with teams and meets deadlines.`,
    `Results-driven ${role} with ${exp}, skilled in ${skillText}. Proven track record of improving processes and delivering projects on time.`,
    `Dependable ${role} with ${exp} in ${skillText}. Focused on quality, clear communication and continuous learning.`,
  ];
}

// ---------- HTML templates ----------
const FONT_SANS = '"Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const FONT_SERIF = 'Georgia, "Times New Roman", serif';

function expHtml(d) {
  return d.experience
    .filter(hasEntry)
    .map((e) => {
      const meta = [e.company, e.location].filter(Boolean).join(", ");
      const dt = dates(e.start, e.end);
      const b = lines(e.bullets);
      return `<div class="entry">
        <div class="row">${dt ? `<span class="date">${esc(dt)}</span>` : ""}<b>${esc(e.title || e.company)}</b></div>
        ${e.title && meta ? `<div class="sub">${esc(meta)}</div>` : ""}
        ${b.length ? `<ul>${b.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
      </div>`;
    })
    .join("");
}

function projHtml(d) {
  return d.projects
    .filter(hasEntry)
    .map((x) => {
      const b = lines(x.bullets);
      return `<div class="entry">
        <div class="row">${x.link ? `<span class="date">${esc(urlText(x.link))}</span>` : ""}<b>${esc(x.name)}</b>${x.tech ? ` <span class="tech">| ${esc(x.tech)}</span>` : ""}</div>
        ${b.length ? `<ul>${b.map((y) => `<li>${esc(y)}</li>`).join("")}</ul>` : ""}
      </div>`;
    })
    .join("");
}

function eduHtml(d) {
  return d.education
    .filter(hasEntry)
    .map(
      (e) => `<div class="entry">
        <div class="row">${e.year ? `<span class="date">${esc(e.year)}</span>` : ""}<b>${esc(e.degree)}</b></div>
        <div class="sub">${esc([e.school, e.score].filter(Boolean).join(" | "))}</div>
      </div>`
    )
    .join("");
}

const skillsHtml = (d) => {
  const s = skillList(d.skills);
  return s.length ? `<p class="skills">${s.map(esc).join(" &bull; ")}</p>` : "";
};

const certsHtml = (d) => {
  const c = lines(d.certifications);
  return c.length ? `<ul>${c.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
};

function mainSections(d, headingClass = "h") {
  const fresher = d.meta.level === "fresher";
  const parts = {
    summary: d.summary.trim() ? `<h2 class="${headingClass}">Summary</h2><p class="sum">${esc(d.summary.trim())}</p>` : "",
    experience: d.experience.some(hasEntry) ? `<h2 class="${headingClass}">${fresher ? "Internships &amp; Experience" : "Work Experience"}</h2>${expHtml(d)}` : "",
    projects: d.projects.some(hasEntry) ? `<h2 class="${headingClass}">Projects</h2>${projHtml(d)}` : "",
    education: d.education.some(hasEntry) ? `<h2 class="${headingClass}">Education</h2>${eduHtml(d)}` : "",
    skills: skillList(d.skills).length ? `<h2 class="${headingClass}">Skills</h2>${skillsHtml(d)}` : "",
    certs: lines(d.certifications).length ? `<h2 class="${headingClass}">Certifications</h2>${certsHtml(d)}` : "",
  };
  const order = fresher
    ? ["summary", "education", "skills", "projects", "experience", "certs"]
    : ["summary", "experience", "projects", "education", "skills", "certs"];
  return order.map((k) => parts[k]).join("");
}

const BASE_CSS = `
  *{box-sizing:border-box}
  html,body{margin:0;padding:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .page{width:210mm;min-height:297mm;background:#fff;color:#1f2937;font-size:10.5pt;line-height:1.45}
  h1,h2,p,ul{margin:0}
  ul{padding-left:5mm;margin-top:1mm}
  li{margin:0 0 .8mm}
  .entry{margin-bottom:3mm;page-break-inside:avoid}
  .row{overflow:hidden}
  .date{float:right;font-size:9.5pt;color:#4b5563;margin-left:4mm}
  .sub{color:#4b5563;font-size:10pt}
  .tech{color:#4b5563;font-weight:400}
  .sum{margin-top:1.5mm}
  .skills{margin-top:1.5mm;line-height:1.6}
  h2{page-break-after:avoid}
`;

function classic(d, a) {
  const p = d.personal;
  return `
  <style>
    @page{size:A4;margin:14mm 0}
    .page{font-family:${FONT_SERIF};padding:0 16mm}
    @media screen{.page{padding:14mm 16mm}}
    .name{text-align:center;font-size:23pt;letter-spacing:.06em;text-transform:uppercase;color:${a};font-weight:700}
    .role{text-align:center;font-size:11.5pt;color:#374151;margin-top:.5mm}
    .contact{text-align:center;font-size:9.5pt;color:#374151;margin:1.5mm 0 3mm}
    .h{font-size:11pt;letter-spacing:.08em;text-transform:uppercase;color:${a};border-bottom:.35mm solid ${a};padding-bottom:.6mm;margin:4mm 0 2mm}
  </style>
  <div class="page">
    <h1 class="name">${esc(p.fullName || "Your Name")}</h1>
    ${p.role ? `<div class="role">${esc(p.role)}</div>` : ""}
    <div class="contact">${contactItems(p).map(esc).join(" &nbsp;|&nbsp; ")}</div>
    ${mainSections(d)}
  </div>`;
}

function modern(d, a) {
  const p = d.personal;
  return `
  <style>
    @page{size:A4;margin:0}
    .page{font-family:${FONT_SANS}}
    .head{background:${a};color:#fff;padding:12mm 16mm 8mm}
    .name{font-size:25pt;font-weight:700}
    .role{font-size:12pt;opacity:.95;margin-top:.5mm}
    .contact{font-size:9.5pt;margin-top:3mm;opacity:.95}
    .body{padding:6mm 16mm 12mm}
    .h{font-size:11pt;text-transform:uppercase;letter-spacing:.07em;color:${a};border-left:1.2mm solid ${a};padding-left:2.5mm;margin:5mm 0 2mm}
    b{color:#111827}
  </style>
  <div class="page">
    <div class="head">
      <h1 class="name">${esc(p.fullName || "Your Name")}</h1>
      ${p.role ? `<div class="role">${esc(p.role)}</div>` : ""}
      <div class="contact">${contactItems(p).map(esc).join(" &nbsp;&bull;&nbsp; ")}</div>
    </div>
    <div class="body">${mainSections(d)}</div>
  </div>`;
}

function minimal(d, a) {
  const p = d.personal;
  return `
  <style>
    @page{size:A4;margin:14mm 0}
    .page{font-family:${FONT_SANS};padding:0 18mm}
    @media screen{.page{padding:16mm 18mm}}
    .name{font-size:26pt;font-weight:300;color:#111827;letter-spacing:.02em}
    .role{font-size:12pt;color:${a};margin-top:.5mm}
    .contact{font-size:9.5pt;color:#6b7280;margin:2mm 0 2mm}
    .h{font-size:9.5pt;text-transform:uppercase;letter-spacing:.18em;color:#6b7280;border-top:.3mm solid #d1d5db;padding-top:2mm;margin:5mm 0 2mm}
  </style>
  <div class="page">
    <h1 class="name">${esc(p.fullName || "Your Name")}</h1>
    ${p.role ? `<div class="role">${esc(p.role)}</div>` : ""}
    <div class="contact">${contactItems(p).map(esc).join(" &nbsp;/&nbsp; ")}</div>
    ${mainSections(d)}
  </div>`;
}

function sidebar(d, a) {
  const p = d.personal;
  const fresher = d.meta.level === "fresher";
  const side = [];
  const c = contactItems(p);
  if (c.length) side.push(`<h2 class="sh">Contact</h2>${c.map((x) => `<p class="ci">${esc(x)}</p>`).join("")}`);
  const sk = skillList(d.skills);
  if (sk.length) side.push(`<h2 class="sh">Skills</h2>${sk.map((x) => `<p class="ci">${esc(x)}</p>`).join("")}`);
  const certs = lines(d.certifications);
  if (certs.length) side.push(`<h2 class="sh">Certifications</h2>${certs.map((x) => `<p class="ci">${esc(x)}</p>`).join("")}`);

  const main = [];
  if (d.summary.trim()) main.push(`<h2 class="h">Profile</h2><p class="sum">${esc(d.summary.trim())}</p>`);
  const blocks = {
    experience: d.experience.some(hasEntry) ? `<h2 class="h">${fresher ? "Internships &amp; Experience" : "Work Experience"}</h2>${expHtml(d)}` : "",
    projects: d.projects.some(hasEntry) ? `<h2 class="h">Projects</h2>${projHtml(d)}` : "",
    education: d.education.some(hasEntry) ? `<h2 class="h">Education</h2>${eduHtml(d)}` : "",
  };
  (fresher ? ["education", "projects", "experience"] : ["experience", "projects", "education"]).forEach((k) => main.push(blocks[k]));

  return `
  <style>
    @page{size:A4;margin:0}
    .page{font-family:${FONT_SANS};padding:0}
    table.cols{width:100%;border-collapse:collapse;height:296mm}
    td.side{width:66mm;background:${a};color:#fff;vertical-align:top;padding:14mm 7mm}
    td.main{vertical-align:top;padding:14mm 12mm 12mm 11mm}
    .name{font-size:21pt;font-weight:700;line-height:1.15}
    .role{font-size:11pt;margin-top:1.5mm;opacity:.95}
    .sh{font-size:10pt;text-transform:uppercase;letter-spacing:.12em;border-bottom:.3mm solid rgba(255,255,255,.6);padding-bottom:1mm;margin:7mm 0 2.5mm}
    .ci{font-size:9.5pt;margin-bottom:1.6mm;word-break:break-word}
    .h{font-size:11pt;text-transform:uppercase;letter-spacing:.08em;color:${a};border-bottom:.35mm solid ${a};padding-bottom:.6mm;margin:5mm 0 2mm}
    .main .h:first-child{margin-top:0}
  </style>
  <div class="page">
    <table class="cols"><tr>
      <td class="side">
        <h1 class="name">${esc(p.fullName || "Your Name")}</h1>
        ${p.role ? `<div class="role">${esc(p.role)}</div>` : ""}
        ${side.join("")}
      </td>
      <td class="main"><div class="main">${main.join("")}</div></td>
    </tr></table>
  </div>`;
}

const RENDER = { classic, modern, minimal, sidebar };

export function renderResumeHtml(d, templateId = "classic", accent = "#2F80ED") {
  const body = (RENDER[templateId] || classic)(d, accent);
  const title = `${d.personal.fullName || "Resume"} - Resume`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${BASE_CSS}</style></head><body>${body}</body></html>`;
}