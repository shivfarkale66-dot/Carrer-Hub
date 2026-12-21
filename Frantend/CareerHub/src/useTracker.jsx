// Job Tracker data (saved in the backend, per candidate): GET/POST/PUT/DELETE /api/tracker
import { useCallback, useEffect, useMemo, useState } from "react";
import { authJson } from "./Authfetch.js";

export const STATUSES = ["SAVED", "APPLIED", "INTERVIEW", "OFFER", "REJECTED"];
export const STATUS_LABEL = { SAVED: "Saved", APPLIED: "Applied", INTERVIEW: "Interview", OFFER: "Offer", REJECTED: "Rejected" };

export default function useTracker() {
  const loggedIn = typeof localStorage !== "undefined" && !!localStorage.getItem("token");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(loggedIn);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!loggedIn) return;
    try {
      const list = await authJson("/api/tracker");
      setItems(Array.isArray(list) ? list : []);
      setError("");
    } catch (e) {
      setError(e.message || "Could not load your tracker.");
    } finally {
      setLoading(false);
    }
  }, [loggedIn]);

  useEffect(() => {
    load();
  }, [load]);

  const byExternal = useMemo(() => {
    const map = new Map();
    items.forEach((t) => map.set(t.externalId, t));
    return map;
  }, [items]);

  const upsert = (saved) =>
    setItems((cur) => [saved, ...cur.filter((t) => t.id !== saved.id)]);

  // job = live job card data; status = one of STATUSES
  const track = async (job, status) => {
    const saved = await authJson("/api/tracker", {
      method: "POST",
      body: JSON.stringify({
        externalId: String(job.id || job.redirectUrl || "").slice(0, 80),
        title: job.title,
        company: job.company,
        location: job.location,
        salary: job.salary,
        url: job.redirectUrl,
        status,
      }),
    });
    upsert(saved);
    return saved;
  };

  const setStatus = async (id, status) => {
    const saved = await authJson(`/api/tracker/${id}`, { method: "PUT", body: JSON.stringify({ status }) });
    upsert(saved);
    return saved;
  };

  const remove = async (id) => {
    await authJson(`/api/tracker/${id}`, { method: "DELETE" });
    setItems((cur) => cur.filter((t) => t.id !== id));
  };

  return { loggedIn, items, byExternal, loading, error, track, setStatus, remove, reload: load };
}