// Number of chats with unread company messages (the red badge on the Messages icon).
// Refreshes every 20 seconds, when the tab gets focus, and when Messages.jsx marks a chat as read.
import { useEffect, useState } from "react";
import { authFetch } from "./Authfetch.js";

export default function useChatUnread(enabled) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled || !localStorage.getItem("token")) {
      setCount(0);
      return undefined;
    }

    let alive = true;
    const load = async () => {
      if (document.hidden) return;
      try {
        const res = await authFetch("/api/chats/unread-count");
        if (res.ok && alive) {
          const data = await res.json();
          setCount(Number(data?.chats) || 0);
        }
      } catch {
        // offline: keep the old number
      }
    };

    load();
    const timer = setInterval(load, 20000);
    window.addEventListener("focus", load);
    window.addEventListener("chat-unread-change", load);
    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener("focus", load);
      window.removeEventListener("chat-unread-change", load);
    };
  }, [enabled]);

  return count;
}