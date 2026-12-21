// ATS resume checker - runs fully in the browser, the resume is never sent to a server.
//
//   analyzeResume(text, { jobDescription, fileType })  ->  { score, label, categories, keywords, tips, stats }
//
// Score (100): Contact 10 + Sections 20 + Keywords 25 + Impact 20 + Length & style 15 + Readability 10

const SKILL_ALIASES = {
  javascript: ["javascript", "js", "ecmascript", "es6"],
  typescript: ["typescript", "ts"],
  react: ["react", "react.js", "reactjs"],
  angular: ["angular", "angularjs"],
  vue: ["vue", "vue.js", "vuejs"],
  node: ["node", "node.js", "nodejs"],
  express: ["express", "express.js", "expressjs"],
  next: ["next.js", "nextjs"],
  html: ["html", "html5"],
  css: ["css", "css3"],
  tailwind: ["tailwind", "tailwindcss", "tailwind css"],
  bootstrap: ["bootstrap"],
  redux: ["redux"],
  java: ["java", "core java", "j2ee", "jdk"],
  "spring boot": ["spring boot", "springboot"],
  spring: ["spring", "spring mvc", "spring framework"],
  hibernate: ["hibernate", "jpa"],
  python: ["python"],
  django: ["django"],
  flask: ["flask"],
  fastapi: ["fastapi"],
  "c++": ["c++", "cpp"],
  "c#": ["c#", "csharp"],
  ".net": [".net", "dotnet", "asp.net"],
  php: ["php", "laravel"],
  go: ["golang"],
  kotlin: ["kotlin"],
  swift: ["swift"],
  android: ["android"],
  flutter: ["flutter"],
  sql: ["sql"],
  mysql: ["mysql"],
  postgresql: ["postgresql", "postgres"],
  mongodb: ["mongodb", "mongo"],
  oracle: ["oracle"],
  redis: ["redis"],
  firebase: ["firebase"],
  "rest api": ["rest api", "rest apis", "restful", "restful api", "restful apis"],
  graphql: ["graphql"],
  microservices: ["microservices", "microservice"],
  git: ["git", "github", "gitlab", "bitbucket"],
  docker: ["docker"],
  kubernetes: ["kubernetes", "k8s"],
  aws: ["aws", "amazon web services", "ec2", "s3"],
  azure: ["azure"],
  gcp: ["gcp", "google cloud"],
  "ci/cd": ["ci/cd", "cicd", "ci cd", "jenkins", "github actions"],
  linux: ["linux", "unix"],
  postman: ["postman"],
  jira: ["jira"],
  agile: ["agile", "scrum", "kanban"],
  testing: ["testing", "junit", "jest", "selenium", "unit testing", "test cases"],
  "data structures": ["data structures", "dsa", "algorithms"],
  oop: ["oop", "oops", "object oriented", "object-oriented"],
  "machine learning": ["machine learning", "ml"],
  "deep learning": ["deep learning"],
  "artificial intelligence": ["artificial intelligence", "ai"],
  "data analysis": ["data analysis", "data analytics", "analytics"],
  pandas: ["pandas"],
  numpy: ["numpy"],
  "power bi": ["power bi", "powerbi"],
  tableau: ["tableau"],
  excel: ["excel", "ms excel", "advanced excel"],
  figma: ["figma"],
  "ui/ux": ["ui/ux", "ux", "ui design", "user experience"],
  seo: ["seo", "search engine optimization"],
  "digital marketing": ["digital marketing", "social media marketing"],
  "content writing": ["content writing", "copywriting"],
  tally: ["tally", "gst", "accounting"],
  sales: ["sales", "lead generation", "business development"],
  "customer service": ["customer service", "customer support", "client handling"],
  communication: ["communication", "communication skills"],
  leadership: ["leadership", "team lead", "led a team"],
  teamwork: ["teamwork", "team player", "collaboration", "collaborated"],
  "problem solving": ["problem solving", "problem-solving", "analytical"],
  "project management": ["project management", "project manager"],
  "time management": ["time management"],
};

const STOP = new Set(
  ("a about above after again all also an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers him his how i if in into is it its just me more most my no nor not now of off on once only or other our out over own same she should so some such than that the their them then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours " +
    "work works working role roles job jobs candidate candidates looking required requirements requirement responsibilities responsibility preferred plus ability able strong good great excellent knowledge understanding experience experienced years year skills skill team teams company companies position opportunity apply join help including include includes etc using use used well must should need needs new based across within related relevant etc full time part immediate hiring location salary").split(" ")
);

const ACTION_VERBS = new Set(
  ("achieved administered analyzed analysed architected assisted automated built collaborated completed conducted configured contributed coordinated created debugged delivered deployed designed developed directed documented drove enhanced established evaluated executed expanded facilitated fixed generated guided handled identified implemented improved increased initiated integrated introduced launched led maintained managed mentored migrated modernized monitored negotiated optimized optimised organized organised oversaw owned partnered performed planned presented processed produced programmed proposed provided published reduced refactored released resolved restructured reviewed scaled secured shipped simplified solved spearheaded streamlined supported tested trained transformed translated upgraded utilized utilised validated wrote").split(" ")
);

const SECTION_RULES = {
  summary: /(summary|objective|profile|about me|career objective)/,
  experience: /(experience|employment|work history|internship|internships)/,
  education: /(education|academic|qualification|qualifications)/,
  skills: /(skills|technical skills|core competencies|competencies|technologies|tech stack|tools)/,
  projects: /(projects|project work|academic projects|personal projects)/,
  extras: /(certification|certifications|courses|achievements|awards|accomplishments|publications|activities|hobbies|languages)/,
};

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

function hasTerm(textLower, term) {
  const re = new RegExp(`(?<![a-z0-9+#])${escapeRe(term)}(?![a-z0-9+#])`, "i");
  return re.test(textLower);
}

const aliasesOf = (canonical) => SKILL_ALIASES[canonical] || [canonical];
const hasSkill = (textLower, canonical) => aliasesOf(canonical).some((a) => hasTerm(textLower, a));

function canonicalFor(word) {
  const w = word.toLowerCase();
  for (const [canonical, list] of Object.entries(SKILL_ALIASES)) {
    if (canonical === w || list.includes(w)) return canonical;
  }
  return null;
}

// Important words of a job description: known skills first, then frequent plain words
export function extractJobKeywords(jd, limit = 22) {
  const text = (jd || "").toLowerCase();
  if (text.trim().length < 20) return [];

  const found = [];
  for (const canonical of Object.keys(SKILL_ALIASES)) {
    let count = 0;
    for (const a of aliasesOf(canonical)) {
      const re = new RegExp(`(?<![a-z0-9+#])${escapeRe(a)}(?![a-z0-9+#])`, "gi");
      count += (text.match(re) || []).length;
    }
    // "Spring Boot" should not also count as plain "Spring"
    if (canonical === "spring") count -= (text.match(/spring\s?boot/g) || []).length;
    if (count > 0) found.push({ term: canonical, count: count + 2, known: true });
  }

  const freq = new Map();
  (text.match(/[a-z][a-z+#.]{3,}/g) || []).forEach((w) => {
    const word = w.replace(/\.+$/, "");
    if (word.length < 4 || STOP.has(word) || canonicalFor(word)) return;
    freq.set(word, (freq.get(word) || 0) + 1);
  });
  [...freq.entries()]
    .filter(([, c]) => c >= 2)
    .forEach(([term, count]) => found.push({ term, count, known: false }));

  return found
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
    .map((k) => k.term);
}

const cleanLine = (l) => l.replace(/^[\s•\-\*▪●·–—>◦■□✓✔➢➤o]+\s+/, "").trim();

function detectSections(lines) {
  const found = {};
  for (const raw of lines) {
    const line = raw.toLowerCase().replace(/[^a-z& ]/g, " ").replace(/\s+/g, " ").trim();
    if (!line || line.split(" ").length > 4) continue;
    for (const [key, re] of Object.entries(SECTION_RULES)) {
      if (re.test(line)) found[key] = true;
    }
  }
  return found;
}

const pct = (n, d) => (d === 0 ? 0 : n / d);
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const round = (n) => Math.round(n);

export function analyzeResume(rawText, options = {}) {
  const { jobDescription = "", fileType = "text" } = options;
  const text = (rawText || "").replace(/\r/g, "").replace(/\u00a0/g, " ");
  const lower = text.toLowerCase();
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const words = (text.match(/[A-Za-z0-9+#.'@/-]+/g) || []).length;

  const tips = [];
  const tip = (level, message) => tips.push({ level, text: message });

  // ---------- 1. Contact (10) ----------
  const email = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text);
  const phoneDigits = (text.match(/(?:\+?\d[\d\s().-]{8,}\d)/g) || []).some((m) => m.replace(/\D/g, "").length >= 10);
  const profileLink = /(linkedin\.com\/in\/|github\.com\/|gitlab\.com\/|behance\.net\/|portfolio|https?:\/\/)/i.test(text);
  const contact = {
    id: "contact",
    label: "Contact details",
    max: 10,
    score: (email ? 4 : 0) + (phoneDigits ? 3 : 0) + (profileLink ? 3 : 0),
    notes: [
      { ok: email, text: email ? "Email address found" : "Email address not found" },
      { ok: phoneDigits, text: phoneDigits ? "Phone number found" : "Phone number not found" },
      { ok: profileLink, text: profileLink ? "LinkedIn / GitHub / portfolio link found" : "No LinkedIn / GitHub / portfolio link" },
    ],
  };
  if (!email) tip("high", "Add a professional email address at the top of your resume.");
  if (!phoneDigits) tip("high", "Add your phone number (10 digits) at the top so recruiters can call you.");
  if (!profileLink) tip("medium", "Add your LinkedIn or GitHub link. Recruiters look at it.");

  // ---------- 2. Sections (20) ----------
  const sec = detectSections(lines);
  const hasExperienceLike = sec.experience || sec.projects;
  const sectionScore =
    (hasExperienceLike ? 6 : 0) +
    (sec.education || /b\.?tech|bachelor|master|mba|b\.?sc|diploma|b\.?com|12th|10th/i.test(lower) ? 5 : 0) +
    (sec.skills ? 5 : 0) +
    (sec.summary ? 2 : 0) +
    (sec.projects || sec.extras ? 2 : 0);
  const sections = {
    id: "sections",
    label: "Resume sections",
    max: 20,
    score: sectionScore,
    notes: [
      { ok: !!hasExperienceLike, text: hasExperienceLike ? "Experience / Projects section found" : "No Experience or Projects heading found" },
      { ok: !!sec.education, text: sec.education ? "Education section found" : "No clear Education heading found" },
      { ok: !!sec.skills, text: sec.skills ? "Skills section found" : "No Skills section found" },
      { ok: !!sec.summary, text: sec.summary ? "Summary / Objective found" : "No Summary or Objective" },
      { ok: !!(sec.projects || sec.extras), text: sec.projects || sec.extras ? "Projects / Certifications found" : "No Projects or Certifications" },
    ],
  };
  if (!hasExperienceLike) tip("high", 'Add a "Work Experience", "Internship" or "Projects" heading. ATS software looks for these exact names.');
  if (!sec.skills) tip("high", 'Add a separate "Skills" section with your tools and technologies.');
  if (!sec.education) tip("medium", 'Add an "Education" heading with your degree, college and year.');
  if (!sec.summary) tip("low", "Add a 2-3 line summary at the top about who you are and what job you want.");

  // ---------- 3. Keywords (25) ----------
  let keywords;
  let keywordScore;
  const jdWords = extractJobKeywords(jobDescription);
  if (jdWords.length >= 3) {
    const matched = jdWords.filter((k) => (canonicalFor(k) ? hasSkill(lower, canonicalFor(k)) : hasTerm(lower, k)));
    const missing = jdWords.filter((k) => !matched.includes(k));
    const rate = pct(matched.length, jdWords.length);
    keywordScore = round(25 * clamp(rate / 0.8, 0, 1)); // 80% match = full marks
    keywords = { source: "job", matched, missing, total: jdWords.length, rate: round(rate * 100) };
    if (missing.length) tip(rate < 0.5 ? "high" : "medium", `Your resume is missing ${missing.length} keywords from the job: ${missing.slice(0, 6).join(", ")}. Add them where they are true for you.`);
  } else {
    const present = Object.keys(SKILL_ALIASES).filter((s) => hasSkill(lower, s));
    keywordScore = round(25 * clamp(present.length / 12, 0, 1));
    keywords = { source: "general", matched: present, missing: [], total: present.length, rate: null };
    if (present.length < 8) tip("high", "Add more skills (tools, languages, technologies). Only " + present.length + " were detected.");
    tip("low", "Paste the job description above to check your resume against that exact job.");
  }
  const keywordCat = {
    id: "keywords",
    label: jdWords.length >= 3 ? "Job keyword match" : "Skills & keywords",
    max: 25,
    score: keywordScore,
    notes:
      keywords.source === "job"
        ? [
            { ok: keywords.rate >= 60, text: `${keywords.matched.length} of ${keywords.total} job keywords found (${keywords.rate}%)` },
            { ok: keywords.missing.length === 0, text: keywords.missing.length ? `${keywords.missing.length} keywords missing` : "All keywords covered" },
          ]
        : [{ ok: keywords.total >= 10, text: `${keywords.total} skills detected` }],
  };

  // ---------- 4. Impact (20) ----------
  const statementLines = lines.filter((l) => cleanLine(l).split(/\s+/).length >= 5);
  const verbLines = statementLines.filter((l) => {
    const first = cleanLine(l).split(/\s+/)[0].toLowerCase().replace(/[^a-z]/g, "");
    return ACTION_VERBS.has(first);
  });
  const bulletLines = lines.filter((l) => /^[•\-*▪●·–◦■➢➤]\s*\S/.test(l));
  const metricLines = statementLines.filter((l) => {
    const stripped = l.replace(/\b(19|20)\d{2}\b/g, "").replace(/\+?\d[\d\s().-]{8,}\d/g, "");
    return /(\d+\s?(%|\+|x\b|k\b|lpa|users|customers|clients|projects|apis|screens|pages|hours|days|ms\b|members|students))|(\b\d{2,}\b)|₹|\$/i.test(stripped);
  });
  const verbRate = pct(verbLines.length, Math.max(statementLines.length, 1));
  const verbPts = round(10 * clamp(verbRate / 0.35, 0, 1));
  const metricPts = round(7 * clamp(metricLines.length / 4, 0, 1));
  const bulletPts = bulletLines.length >= 5 || statementLines.length >= 8 ? 3 : bulletLines.length >= 2 ? 2 : 0;
  const impact = {
    id: "impact",
    label: "Impact & achievements",
    max: 20,
    score: verbPts + metricPts + bulletPts,
    notes: [
      { ok: verbRate >= 0.3, text: `${verbLines.length} lines start with a strong action verb` },
      { ok: metricLines.length >= 3, text: `${metricLines.length} lines have numbers or results` },
      { ok: bulletPts >= 2, text: bulletPts >= 2 ? "Points are written as short lines / bullets" : "Few bullet points found" },
    ],
  };
  if (verbRate < 0.3) tip("high", 'Start each point with an action verb like "Built", "Developed", "Designed", "Improved" instead of "Responsible for".');
  if (metricLines.length < 3) tip("high", 'Add numbers to your points. Example: "Built 12 REST APIs used by 500+ users" or "Reduced load time by 30%".');
  if (bulletPts < 2) tip("medium", "Write achievements as short bullet points, not long paragraphs.");

  // ---------- 5. Length & style (15) ----------
  let lengthPts;
  if (words >= 300 && words <= 900) lengthPts = 8;
  else if ((words >= 200 && words < 300) || (words > 900 && words <= 1200)) lengthPts = 5;
  else if (words >= 120) lengthPts = 2;
  else lengthPts = 0;
  const firstPerson = (lower.match(/\b(i|my|me|myself)\b/g) || []).length;
  const pronounPts = firstPerson <= 3 ? 3 : firstPerson <= 8 ? 1 : 0;
  const yearHits = (text.match(/\b(19|20)\d{2}\b/g) || []).length;
  const datePts = yearHits >= 3 ? 4 : yearHits >= 1 ? 2 : 0;
  const style = {
    id: "style",
    label: "Length & style",
    max: 15,
    score: lengthPts + pronounPts + datePts,
    notes: [
      { ok: words >= 300 && words <= 900, text: `${words} words ${words >= 300 && words <= 900 ? "(good length)" : words < 300 ? "(too short)" : "(too long)"}` },
      { ok: firstPerson <= 3, text: firstPerson <= 3 ? 'No overuse of "I / my"' : `"I / my" used ${firstPerson} times` },
      { ok: yearHits >= 3, text: yearHits >= 3 ? "Dates / years are mentioned" : "Add dates (month and year) for jobs, projects and education" },
    ],
  };
  if (words < 200) tip("high", `Your resume has only ${words} words. Add details about projects, skills and achievements (aim for 300-700 words).`);
  else if (words < 300) tip("medium", `Your resume is a bit short (${words} words). Add one more project or more detail.`);
  if (words > 1000) tip("medium", `Your resume is long (${words} words). Keep it to 1-2 pages and remove old or irrelevant points.`);
  if (firstPerson > 3) tip("low", 'Remove "I" and "my" from your resume. Write "Built a login system" instead of "I built a login system".');
  if (yearHits < 3) tip("medium", "Add dates (for example Jun 2024 - Aug 2024) to experience, projects and education.");

  // ---------- 6. Readability for ATS (10) ----------
  const oddChars = (text.match(/[^\x20-\x7E\u2022\u2013\u2014\u2018\u2019\u201c\u201d\u20b9\n\t•●▪·◦■➢➤–—]/g) || []).length;
  const oddRate = pct(oddChars, Math.max(text.length, 1));
  const readable = words >= 80;
  const goodType = ["pdf", "docx", "text"].includes(fileType);
  const readability = {
    id: "readability",
    label: "ATS readability",
    max: 10,
    score: (readable ? 5 : 0) + (oddRate < 0.03 ? 3 : oddRate < 0.08 ? 1 : 0) + (goodType ? 2 : 0),
    notes: [
      { ok: readable, text: readable ? "Text can be read by ATS" : "Almost no text could be read (image-based resume?)" },
      { ok: oddRate < 0.03, text: oddRate < 0.03 ? "No strange symbols" : "Many strange symbols (icons, tables or fancy fonts)" },
      { ok: goodType, text: goodType ? "File type is ATS friendly" : "Use PDF or DOCX" },
    ],
  };
  if (!readable) tip("high", "ATS could not read text from this file. It may be a scanned image. Export your resume as a text-based PDF or DOCX.");
  if (oddRate >= 0.03) tip("medium", "Avoid icons, graphics, tables and fancy fonts. ATS often reads them as garbage text.");

  const categories = [contact, sections, keywordCat, impact, style, readability];
  const score = clamp(categories.reduce((sum, c) => sum + c.score, 0), 0, 100);
  const label = score >= 80 ? "Excellent" : score >= 65 ? "Good" : score >= 50 ? "Average" : "Needs work";

  const order = { high: 0, medium: 1, low: 2 };
  tips.sort((a, b) => order[a.level] - order[b.level]);

  return {
    score,
    label,
    categories,
    keywords,
    tips,
    stats: {
      words,
      lines: lines.length,
      bullets: bulletLines.length,
      actionVerbLines: verbLines.length,
      metricLines: metricLines.length,
    },
  };
}

// ---------- file reading (browser) ----------

// Turns pdf.js text items into lines (items on the same height form one line)
export async function extractPdfText(pdfjs, arrayBuffer) {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(arrayBuffer), useSystemFonts: true }).promise;
  const out = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    let lastY = null;
    let line = "";
    for (const item of content.items) {
      if (!("str" in item)) continue;
      const y = Math.round(item.transform[5]);
      if (lastY !== null && Math.abs(y - lastY) > 3) {
        out.push(line.trim());
        line = "";
      }
      line += item.str + (item.hasEOL ? "" : " ");
      lastY = y;
    }
    if (line.trim()) out.push(line.trim());
    out.push("");
  }
  return { text: out.join("\n").replace(/[ \t]+/g, " "), pages: doc.numPages };
}

export async function readResumeFile(file) {
  const name = file.name.toLowerCase();
  if (name.endsWith(".txt")) return { text: await file.text(), fileType: "text" };

  if (name.endsWith(".pdf")) {
    const pdfjs = await import("pdfjs-dist");
    const worker = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
    pdfjs.GlobalWorkerOptions.workerSrc = worker;
    const { text, pages } = await extractPdfText(pdfjs, await file.arrayBuffer());
    return { text, fileType: "pdf", pages };
  }

  if (name.endsWith(".docx")) {
    const mod = await import("mammoth/mammoth.browser.js");
    const mammoth = mod.default || mod;
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return { text: result.value, fileType: "docx" };
  }

  throw new Error("Please upload a PDF, DOCX or TXT file.");
}

// ---------- job match % (used on job cards) ----------
// title words that say nothing about skills
const GENERIC_TITLE = new Set(
  "senior junior associate executive manager head trainee intern internship fresher stack assistant officer coordinator lead principal staff".split(" ")
);

// How well does the resume cover the keywords of one job? Returns null when we cannot tell.
export function keywordMatch(resumeText, jobText, title = "") {
  const resume = String(resumeText || "").toLowerCase();
  if (resume.trim().length < 40) return null;

  const found = extractJobKeywords(`${title}. ${title}. ${jobText || ""}`, 14);
  const titleWords = (String(title).toLowerCase().match(/[a-z][a-z+#.]{3,}/g) || [])
    .map((w) => w.replace(/\.+$/, ""))
    .filter((w) => w.length >= 4 && !STOP.has(w) && !GENERIC_TITLE.has(w));
  const keywords = [...new Set([...found.filter((k) => !GENERIC_TITLE.has(k)), ...titleWords])].slice(0, 16);
  if (keywords.length < 3) return null;

  const matched = keywords.filter((k) => (canonicalFor(k) ? hasSkill(resume, canonicalFor(k)) : hasTerm(resume, k)));
  return {
    percent: Math.round((matched.length * 100) / keywords.length),
    matched,
    missing: keywords.filter((k) => !matched.includes(k)),
    total: keywords.length,
  };
}