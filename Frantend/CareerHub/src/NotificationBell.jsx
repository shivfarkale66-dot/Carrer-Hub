// Put this file in: src/NotificationBell.jsx   (replaces your file)
// Same data logic as before (authFetch, /api/notifications/my, mark read, refresh every 30s).
// New: bell icon (lucide) instead of the emoji, and the panel position:
//   Phone, bottom bar (placeUp):  panel opens ABOVE the bottom bar
//   Phone, top bar (admin):       panel opens below the top bar
//   Laptop:                       normal dropdown under the bell
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { Bell } from "lucide-react";
import { authFetch } from "./Api.js";

function useIsDesktop() {
  const query = "(min-width: 1024px)";
  const [desktop, setDesktop] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setDesktop(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return desktop;
}

export default function NotificationBell({ placeUp = false }) {
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();
  const boxRef = useRef(null);
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);

  const load = async () => {
    try {
      const res = await authFetch("/api/notifications/my");
      if (res.ok) {
        const list = await res.json();
        setItems(Array.isArray(list) ? list : []);
      }
    } catch {
      setItems([]);
    }
  };

  useEffect(() => {
    if (!localStorage.getItem("token")) return;

    load();

    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, []);

  // laptop: click outside closes the panel
  useEffect(() => {
    if (!open || !isDesktop) return;
    const onDown = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open, isDesktop]);

  const unread = items.filter((n) => !n.read).length;

  const openItem = async (n) => {
    setOpen(false);

    if (!n.read) {
      try {
        await authFetch(`/api/notifications/${n.id}/read`, {
          method: "PUT",
        });
      } catch {
        /* ignore */
      }

      load();
    }

    if (n.link) navigate(n.link);
  };

  const panel = (
    <div className="max-h-[60vh] overflow-y-auto rounded-xl border border-gray-200 bg-white text-gray-900 shadow-xl lg:max-h-96">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
        <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>

        {unread > 0 && (
          <span className="rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700">
            {unread} New
          </span>
        )}
      </div>

      {/* Notification List */}
      {items.length === 0 ? (
        <p className="p-5 text-center text-sm text-gray-500">No notifications yet.</p>
      ) : (
        items.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => openItem(n)}
            className={`block w-full border-b border-gray-100 p-4 text-left transition hover:bg-gray-50 ${
              n.read ? "opacity-60" : "bg-blue-50/40"
            }`}
          >
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900">{n.title}</p>

                <p className="mt-1 text-xs leading-5 text-gray-600">{n.message}</p>
              </div>

              {!n.read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-600" />}
            </div>
          </button>
        ))
      )}
    </div>
  );

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`relative grid place-items-center ${
          placeUp ? "h-[22px] w-[22px]" : "h-10 w-10 rounded-full transition-transform duration-300 hover:scale-110"
        }`}
        aria-label="Notifications"
      >
        <Bell size={placeUp ? 22 : 24} />

        {unread > 0 && (
          <span className={`absolute grid ${placeUp ? "-right-2 -top-2" : "right-0 top-0"} min-h-[18px] min-w-[18px] place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white`}>
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open &&
        (isDesktop ? (
          <div className="absolute right-0 top-full z-[70] mt-3 w-80">{panel}</div>
        ) : (
          createPortal(
            <>
              <div className="fixed inset-0 z-[60]" onClick={() => setOpen(false)} />
              <div
                className={`fixed inset-x-3 z-[70] ${
                  placeUp ? "bottom-[calc(4.75rem+env(safe-area-inset-bottom))]" : "top-24"
                }`}
              >
                {panel}
              </div>
            </>,
            document.body
          )
        ))}
    </div>
  );
}