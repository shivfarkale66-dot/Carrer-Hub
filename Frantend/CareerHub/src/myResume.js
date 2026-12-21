// The resume used for "match %" on job cards.
// Order: a resume saved from the ATS Checker, else the draft of the Resume Builder. Stays in this browser.
import { emptyResume, resumeToText } from "./ResumeTemplates.jsx";

const OWN = "ch_my_resume_text";
const DRAFT = "ch_resume_draft_v1";

export function getMyResumeText() {
  try {
    const own = localStorage.getItem(OWN);
    if (own && own.trim().length > 40) return own;
  } catch {
    // storage blocked
  }
  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT));
    if (draft?.data) {
      const text = resumeToText({ ...emptyResume(), ...draft.data });
      if (text.trim().length > 40) return text;
    }
  } catch {
    // no draft yet
  }
  return "";
}

export function saveMyResumeText(text) {
  try {
    localStorage.setItem(OWN, text);
    window.dispatchEvent(new Event("my-resume-change"));
    return true;
  } catch {
    return false;
  }
}