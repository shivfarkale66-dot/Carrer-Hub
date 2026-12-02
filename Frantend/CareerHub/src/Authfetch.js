// Use authFetch() when you need the raw Response, authJson() when you want parsed data.
// Both add the JWT token and send the user to /login if the token is missing or expired.
import { API_BASE } from "./Config.js";

let ending = false;

// Login khatam: token / user hatao aur Login page par bhejo (ek hi baar).
// Token expire (24 ghante), galat secret ya server restart ke baad 401 aata hai -> yahi sab sambhalta hai.
export function endSession() {
  const hadToken = !!localStorage.getItem("token");

  localStorage.removeItem("token");
  localStorage.removeItem("loggedInUser");
  window.dispatchEvent(new Event("auth-change"));

  const onAuthPage = ["/login", "/signup", "/forgot-password", "/verify-email"].includes(window.location.pathname);
  if (hadToken && !ending && !onAuthPage) {
    ending = true;
    window.location.href = "/login";
  }
}

export async function authFetch(path, options = {}) {
  const token = localStorage.getItem("token");

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  // Token missing, wrong or expired -> log out and go to Login
  if (res.status === 401) endSession();

  return res;
}

export async function authJson(path, options = {}) {
  const res = await authFetch(path, options);

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }

  if (res.status === 401) {
    const err = new Error("Session expired. Please login again.");
    err.status = 401;
    throw err;
  }
  if (res.status === 403) throw new Error("Access denied.");
  if (!res.ok) throw new Error(data?.message || "Request failed");
  return data;
}