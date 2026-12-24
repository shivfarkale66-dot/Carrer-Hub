// CareerHub Support bot - decides the automatic reply for a message.
//   getReply(text, { name, loggedIn })  ->  { text, links: [{label, to}], chips: [string] }
//
// To teach the bot something new, add one object to INTENTS below:
//   keys  = words / phrases the user may type (English or Hinglish, lowercase)
//   en    = reply in English,  hi = optional reply in Hinglish (used when the user writes Hinglish)

const HINGLISH_WORDS = [
  "kaise", "kya", "kyu", "kyun", "mujhe", "mera", "meri", "mere", "nahi", "nahin", "hai", "hain", "karu", "karna",
  "kare", "karein", "chahiye", "batao", "bataiye", "bhai", "naukri", "kaam", "kahan", "kab", "kitna", "wala", "wali",
  "bhejo", "dikhao", "madad", "samajh", "nhi", "krna", "kro", "kru", "hoga", "hota", "toh", "aur", "ya", "sir",
  "gaya", "gayi", "bhul", "aaya", "aayi", "milega", "banana", "banao", "mein", "hu", "bhi", "namaste",
];

export const START_CHIPS = ["Find jobs", "How to apply", "Check my resume (ATS)", "Interview help", "Talk to support"];

const L = {
  jobs: { label: "Find Jobs", to: "/jobs" },
  live: { label: "Live Jobs (India)", to: "/live-jobs" },
  tracker: { label: "Job Tracker", to: "/tracker" },
  tests: { label: "Skill Tests", to: "/tests" },
  companies: { label: "Companies", to: "/companies" },
  ats: { label: "ATS Resume Checker", to: "/ats-checker" },
  builder: { label: "Resume Builder", to: "/resume-builder" },
  dash: { label: "My Dashboard", to: "/dashboard" },
  interviews: { label: "My Interviews", to: "/my-interviews" },
  messages: { label: "Messages", to: "/messages" },
  contact: { label: "Contact Support", to: "/contact" },
  help: { label: "Help & FAQ", to: "/help" },
  forgot: { label: "Reset Password", to: "/forgot-password" },
  login: { label: "Login", to: "/login" },
  signup: { label: "Sign Up", to: "/signup" },
  profile: { label: "My Profile", to: "/profile" },
  settings: { label: "Settings", to: "/settings" },
  notifications: { label: "Notifications", to: "/notifications" },
  about: { label: "About CareerHub", to: "/about" },
};

const INTENTS = [
  {
    id: "greeting",
    keys: ["hi", "hii", "hiii", "hello", "hey", "hlo", "helo", "namaste", "good morning", "good afternoon", "good evening", "hy"],
    en: { text: "Hi {name}! 👋 I'm the CareerHub Support assistant. I reply instantly, any time. What do you need help with?", chips: START_CHIPS },
    hi: { text: "Namaste {name}! 👋 Main CareerHub Support hu. Main turant jawab deta hu. Aapko kis cheez mein madad chahiye?", chips: START_CHIPS },
  },
  {
    id: "apply",
    keys: ["apply", "applying", "application kaise", "apply kaise", "how to apply", "apply karna", "job apply", "apply now"],
    en: {
      text: "Applying is easy:\n1. Log in to your account\n2. Open Find Jobs and pick a job\n3. Press Apply Now and fill the form (experience, expected package, joining time)\n4. Upload your resume (PDF or DOC) and submit\n\nYou can see the status in your Dashboard.",
      links: [L.jobs, L.dash],
      chips: ["Resume tips", "Fresher help", "Track my application"],
    },
    hi: {
      text: "Apply karna bahut aasan hai:\n1. Apne account mein login karo\n2. Find Jobs kholkar job chuno\n3. Apply Now dabao aur form bharo (experience, expected package, kab join kar sakte ho)\n4. Resume (PDF ya DOC) upload karke submit karo\n\nStatus Dashboard mein dikhega.",
      links: [L.jobs, L.dash],
      chips: ["Resume tips", "Fresher help", "Track my application"],
    },
  },
  {
    id: "status",
    keys: ["status", "track", "tracking", "applied", "shortlisted", "shortlist", "rejected", "selected", "my application", "meri application", "application status", "result", "kya hua"],
    needsLogin: true,
    en: {
      text: "Open your Dashboard to see all your applications and their status (Applied, Shortlisted, Interview, Selected or Rejected). You also get a notification when the status changes.",
      links: [L.dash, L.notifications],
      chips: ["Interview help", "Talk to support"],
    },
    hi: {
      text: "Apni saari applications aur unka status (Applied, Shortlisted, Interview, Selected ya Rejected) Dashboard mein dikhta hai. Status badalne par notification bhi aati hai.",
      links: [L.dash, L.notifications],
      chips: ["Interview help", "Talk to support"],
    },
  },
  {
    id: "tests",
    keys: ["test", "tests", "skill test", "mock test", "quiz", "mcq", "java test", "python test", "sql test", "c++ test", "online test", "exam", "coding test", "assessment"],
    needsLogin: true,
    en: { text: "Take a free skill test: Java, Python, C++ or SQL. You get 10 random questions in 15 minutes and your score, the right answers and explanations right after you submit.", links: [L.tests], chips: ["Resume tips", "Find jobs"] },
    hi: { text: "Free skill test do: Java, Python, C++ ya SQL. 15 minute mein 10 random sawaal aate hain, aur submit karte hi score, sahi jawab aur explanation mil jata hai.", links: [L.tests], chips: ["Resume tips", "Find jobs"] },
  },
  {
    id: "tracker",
    keys: ["job tracker", "tracker", "saved jobs", "save job", "i applied", "applied on other site", "track jobs", "kahan apply kiya"],
    needsLogin: true,
    en: { text: "Use the Job Tracker to keep every live job you saved or applied to. On Live Jobs press Save, or I applied after you apply on the employer's page. Then move the job to Interview, Offer or Rejected as things change.", links: [L.tracker, L.live], chips: ["Find jobs", "Resume tips"] },
    hi: { text: "Job Tracker mein wo saari live jobs rehti hain jo aapne save ki ya jahan apply kiya. Live Jobs par Save dabao, ya employer ke page par apply karne ke baad I applied dabao. Phir jaise-jaise baat aage badhe, job ko Interview, Offer ya Rejected mein move karo.", links: [L.tracker, L.live], chips: ["Find jobs", "Resume tips"] },
  },
  {
    id: "resume",
    keys: ["resume", "cv", "ats", "resume builder", "make resume", "create resume", "download resume", "ats score", "resume score", "resume check", "resume banana", "resume tips", "resume kaise", "biodata", "resume upload"],
    en: {
      text: "Your resume decides if a recruiter ever sees your application. Use our free ATS Resume Checker: upload your resume (and optionally a job description) and get a score out of 100, missing keywords and fixes.\n\nTips: use a simple layout, add a Skills section, start points with action verbs and add numbers (for example \"Built 12 APIs used by 500+ users\").",
      links: [L.builder, L.ats],
      chips: ["How to apply", "Fresher help"],
    },
    hi: {
      text: "Aapka resume hi decide karta hai ki recruiter aapki application dekhega ya nahi. Hamara free ATS Resume Checker use karo: resume (aur chaho to job description) daalo aur 100 mein se score, missing keywords aur sudhaar ke tareeke pao.\n\nTips: simple layout rakho, Skills section jodo, har point action verb se shuru karo aur numbers likho (jaise \"500+ users ke liye 12 APIs banayi\").",
      links: [L.builder, L.ats],
      chips: ["How to apply", "Fresher help"],
    },
  },
  {
    id: "interview",
    keys: ["interview", "video call", "join call", "call kaise", "interview kaise", "schedule", "interview link", "meeting", "camera", "mic", "microphone"],
    needsLogin: true,
    en: {
      text: "When a recruiter schedules your interview you get a notification and it shows in My Interviews. Press Join Call at the interview time.\n\nBefore the call: allow camera and microphone in your browser, use a stable internet connection and join 5 minutes early.",
      links: [L.interviews, L.notifications],
      chips: ["Talk to support", "Resume tips"],
    },
    hi: {
      text: "Recruiter interview schedule karta hai to notification aati hai aur wo My Interviews mein dikhta hai. Interview ke time par Join Call dabao.\n\nCall se pehle: browser mein camera aur microphone ki permission do, achha internet rakho aur 5 minute pehle join karo.",
      links: [L.interviews, L.notifications],
      chips: ["Talk to support", "Resume tips"],
    },
  },
  {
    id: "password",
    keys: ["password", "forgot", "forgot password", "reset", "login nahi", "cant login", "can't login", "unable to login", "login problem", "password bhul", "bhul gaya", "change password"],
    en: {
      text: "To reset a forgotten password: open the Login page, press Forgot Password, enter your email and follow the steps.\n\nTo change your password while logged in: Settings > Password.",
      links: [L.forgot, L.settings],
      chips: ["Verification code", "Talk to support"],
    },
    hi: {
      text: "Password bhul gaye? Login page par Forgot Password dabao, apna email daalo aur steps follow karo.\n\nLogin hone par password badalna ho to: Settings > Password.",
      links: [L.forgot, L.settings],
      chips: ["Verification code", "Talk to support"],
    },
  },
  {
    id: "verify",
    keys: ["verify", "verification", "otp", "code nahi", "verification code", "email verify", "code not received", "resend", "code kaha"],
    en: {
      text: "After sign up we send a verification code to your email. If you cannot see it: check your Spam / Promotions folder, wait a minute and press Resend Code on the verify page. Make sure the email address is typed correctly.",
      links: [L.signup, L.contact],
      chips: ["Talk to support"],
    },
    hi: {
      text: "Sign up ke baad email par verification code aata hai. Na dikhe to Spam / Promotions folder dekho, 1 minute ruko aur verify page par Resend Code dabao. Email sahi likha hai ye bhi check karo.",
      links: [L.signup, L.contact],
      chips: ["Talk to support"],
    },
  },
  {
    id: "fresher",
    keys: ["fresher", "freshers", "no experience", "zero experience", "student", "graduate", "college", "internship", "intern", "0 experience", "bina experience"],
    en: {
      text: "Freshers are welcome! In the Apply form choose \"Fresher\" as your experience. You do not need to fill current company or package.\n\nTip: add your projects, internships and skills to your resume, they matter more than experience for freshers. Check the Internship filter on the Find Jobs page.",
      links: [{ label: "Internships", to: "/jobs?type=Internship" }, L.ats],
      chips: ["How to apply", "Resume tips"],
    },
    hi: {
      text: "Freshers ka swagat hai! Apply form mein experience mein \"Fresher\" chuno. Current company ya package bharne ki zaroorat nahi.\n\nTip: resume mein apne projects, internships aur skills likho, freshers ke liye wahi zyada matter karte hain. Find Jobs page par Internship filter bhi dekho.",
      links: [{ label: "Internships", to: "/jobs?type=Internship" }, L.ats],
      chips: ["How to apply", "Resume tips"],
    },
  },
  {
    id: "salary",
    keys: ["salary", "package", "lpa", "ctc", "expected salary", "pay", "kitna milega", "stipend"],
    en: {
      text: "Every job card shows the salary range offered by the company. In the Apply form you enter your expected package. Be realistic: compare it with the range shown on the job.",
      links: [L.jobs],
      chips: ["How to apply"],
    },
    hi: {
      text: "Har job card par company ki salary range likhi hoti hai. Apply form mein aap apna expected package daalte ho. Job par dikhi range se milakar realistic package likho.",
      links: [L.jobs],
      chips: ["How to apply"],
    },
  },
  {
    id: "jobs",
    keys: ["job", "jobs", "vacancy", "vacancies", "opening", "openings", "hiring", "naukri", "find job", "find jobs", "job search", "kaam chahiye", "work from home", "remote", "part time", "full time"],
    en: {
      text: "Open Find Jobs to search by title, location, job type and experience. Use the Filters button to narrow results and the star to save a job for later. For real openings from across India, check Live Jobs.",
      links: [L.jobs, L.live, L.companies],
      chips: ["How to apply", "Fresher help"],
    },
    hi: {
      text: "Find Jobs kholkar title, location, job type aur experience se search karo. Filters button se results chhote karo aur star dabake job baad ke liye save karo.",
      links: [L.jobs, L.companies],
      chips: ["How to apply", "Fresher help"],
    },
  },
  {
    id: "companies",
    keys: ["company", "companies", "employer", "employers", "organisation", "organization", "firm"],
    en: { text: "Browse the Companies page to see company profiles, open jobs and details. Open a company and press Message to chat with its recruiter.", links: [L.companies, L.messages], chips: ["Find jobs"] },
    hi: { text: "Companies page par company profiles, open jobs aur details dekho. Kisi company ko kholkar Message dabao aur recruiter se chat karo.", links: [L.companies, L.messages], chips: ["Find jobs"] },
  },
  {
    id: "messages",
    keys: ["message", "messages", "chat", "recruiter", "hr", "reply nahi", "recruiter reply", "unread"],
    needsLogin: true,
    en: { text: "Use Messages to chat with recruiters, like on LinkedIn. A red number on the Messages icon shows unread chats. You can also send your resume file inside the chat.", links: [L.messages], chips: ["Resume tips", "Talk to support"] },
    hi: { text: "Messages mein recruiters se chat karo, bilkul LinkedIn jaisa. Messages icon par laal number unread chats dikhata hai. Chat mein resume file bhi bhej sakte ho.", links: [L.messages], chips: ["Resume tips", "Talk to support"] },
  },
  {
    id: "profile",
    keys: ["profile", "update profile", "edit profile", "photo", "profile picture", "skills add", "my details", "profile update"],
    needsLogin: true,
    en: { text: "You can update your name, photo, skills and other details on your Profile page. A complete profile gets more attention from recruiters.", links: [L.profile, L.settings], chips: ["Resume tips"] },
    hi: { text: "Apna naam, photo, skills aur baaki details Profile page par badal sakte ho. Poora profile hone par recruiters zyada dhyan dete hain.", links: [L.profile, L.settings], chips: ["Resume tips"] },
  },
  {
    id: "delete",
    keys: ["delete account", "remove account", "close account", "account delete", "account band"],
    needsLogin: true,
    en: { text: "You can delete your account from Settings > Delete Account. This removes your data, so please be sure before you confirm.", links: [L.settings], chips: ["Talk to support"] },
    hi: { text: "Account Settings > Delete Account se delete hota hai. Isse aapka data hat jata hai, isliye confirm karne se pehle soch lena.", links: [L.settings], chips: ["Talk to support"] },
  },
  {
    id: "notifications",
    keys: ["notification", "notifications", "bell", "alert", "alerts"],
    needsLogin: true,
    en: { text: "The bell icon shows your notifications: application updates, interview schedules and recruiter replies.", links: [L.notifications], chips: ["Track my application"] },
    hi: { text: "Bell icon par aapki notifications dikhti hain: application updates, interview schedule aur recruiter ke reply.", links: [L.notifications], chips: ["Track my application"] },
  },
  {
    id: "free",
    keys: ["free", "price", "pricing", "charge", "charges", "fees", "fee", "paid", "cost", "paisa", "paise"],
    en: { text: "CareerHub is free for job seekers. You never pay to apply for a job. If anyone asks you for money in the name of a job, do not pay and contact us.", links: [L.contact], chips: ["Find jobs"] },
    hi: { text: "CareerHub job seekers ke liye free hai. Job apply karne ke liye kabhi paise nahi dene padte. Agar koi job ke naam par paise maange to mat dena aur humein batao.", links: [L.contact], chips: ["Find jobs"] },
  },
  {
    id: "about",
    keys: ["what is careerhub", "about careerhub", "about", "kya hai", "who are you", "tum kaun", "aap kaun", "careerhub kya"],
    en: { text: "CareerHub is a job portal where you can find jobs, talk to recruiters, attend video interviews and check your resume, all in one place.", links: [L.about, L.jobs], chips: START_CHIPS },
    hi: { text: "CareerHub ek job portal hai jahan aap jobs dhundh sakte ho, recruiters se chat kar sakte ho, video interview de sakte ho aur resume check kar sakte ho, sab ek hi jagah.", links: [L.about, L.jobs], chips: START_CHIPS },
  },
  {
    id: "human",
    keys: ["support", "human", "agent", "admin", "contact", "talk to", "call me", "email us", "complaint", "problem", "issue", "not working", "bug", "error", "help me", "customer care", "baat karni"],
    en: { text: "Need a person? Send us a message on the Contact page and our team will reply by email. You can also read the Help & FAQ page for quick answers.", links: [L.contact, L.help], chips: ["Find jobs", "Resume tips"] },
    hi: { text: "Kisi insaan se baat karni hai? Contact page par message bhejo, hamari team email par reply karegi. Jaldi jawab ke liye Help & FAQ page bhi dekh sakte ho.", links: [L.contact, L.help], chips: ["Find jobs", "Resume tips"] },
  },
  {
    id: "thanks",
    keys: ["thanks", "thank you", "thankyou", "thx", "ty", "shukriya", "dhanyavad", "great", "awesome", "nice"],
    en: { text: "You're welcome! 😊 Good luck with your job search. Ask me anything else any time.", chips: ["Find jobs", "Resume tips"] },
    hi: { text: "Koi baat nahi! 😊 Job search ke liye all the best. Kuch aur poochna ho to batao.", chips: ["Find jobs", "Resume tips"] },
  },
  {
    id: "bye",
    keys: ["bye", "goodbye", "tata", "see you", "ok bye", "good night"],
    en: { text: "Bye! 👋 Come back any time you need help." },
    hi: { text: "Bye! 👋 Jab bhi madad chahiye, wapas aana." },
  },
];

const FALLBACK = {
  en: { text: "Sorry, I did not understand that. I can help with jobs, applying, resume and ATS score, interviews, your account and messages. Pick one below, or contact our team.", links: [L.help, L.contact], chips: START_CHIPS },
  hi: { text: "Maaf karna, main ye samajh nahi paaya. Main jobs, apply karna, resume aur ATS score, interview, account aur messages mein madad kar sakta hu. Neeche se chuno ya hamari team se baat karo.", links: [L.help, L.contact], chips: START_CHIPS },
};

const normalize = (t) =>
  ` ${String(t || "").toLowerCase().replace(/[^a-z0-9\u0900-\u097f' ]/g, " ").replace(/\s+/g, " ").trim()} `;

const isHinglish = (n) => HINGLISH_WORDS.some((w) => n.includes(` ${w} `));

function scoreIntent(n, intent) {
  let score = 0;
  for (const key of intent.keys) {
    if (n.includes(` ${key} `)) score += key.includes(" ") ? 3 : 1;
  }
  return score;
}

// Chips send these exact sentences, so they are mapped to clear intents
const CHIP_TO_TEXT = {
  "Find jobs": "find jobs",
  "How to apply": "how to apply",
  "Check my resume (ATS)": "resume ats score",
  "Resume tips": "resume tips",
  "Interview help": "interview help",
  "Talk to support": "talk to support",
  "Fresher help": "fresher help",
  "Track my application": "track my application status",
  "Verification code": "verification code",
};

export function getReply(input, ctx = {}) {
  const raw = String(input || "").trim();
  const n = normalize(CHIP_TO_TEXT[raw] || raw);
  const hinglish = isHinglish(normalize(raw));
  const name = typeof ctx?.name === "string" ? ctx.name.trim() : "";
  const firstName = name.split(/\s+/)[0] || "there";

  let best = null;
  let bestScore = 0;
  for (const intent of INTENTS) {
    const s = scoreIntent(n, intent);
    if (s > bestScore) {
      best = intent;
      bestScore = s;
    }
  }

  const pick = (block) => (hinglish && block.hi ? block.hi : block.en);

  if (!best) {
    const f = pick(FALLBACK);
    return { text: f.text, links: f.links || [], chips: f.chips || [] };
  }

  if (best.needsLogin && !ctx?.loggedIn) {
    return {
      text: hinglish
        ? "Ye dekhne ke liye pehle login karna hoga. Account nahi hai to Sign Up karo, ye free hai."
        : "Please log in first to use this. If you do not have an account yet, sign up. It is free.",
      links: [L.login, L.signup],
      chips: ["Find jobs", "Resume tips"],
    };
  }

  const r = pick(best);
  return {
    text: r.text.replace("{name}", firstName),
    links: r.links || [],
    chips: r.chips || [],
  };
}