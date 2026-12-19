// Put this file in: src/Navbar.jsx   (replaces your old Navbar.jsx)
//
// Laptop: top bar with icon + name for every menu item, bell, profile circle
// Phone (LinkedIn style):
//   top    -> logo, NotificationBell, Profile circle
//   bottom -> Home, Find Jobs, Companies, Messages, Help
// Admin phone: top -> logo, bell, Admin badge, Messages, Logout
//              bottom -> Interviews, Live, Applications, Jobs, Contact
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Home, Briefcase, Building2, HelpCircle,
  MessageCircle, LogOut, Calendar, Radio, FileText, Mail, FileCheck,
} from "lucide-react";
import logo from "./assets/careerhub-icon.png";
import NotificationBell from "./NotificationBell.jsx";
import useChatUnread from "./useChatUnread.jsx";

// Theme: "blue" (footer jaisa) ya "orange" (purana) — sirf ye ek line badlo
const THEME = "blue";

const THEMES = {
  blue: {
    barFloat: "bg-[#071A4D]/80 backdrop-blur-lg border-[#0B3FA8] shadow-[0_8px_30px_#0B3FA877]",
    text: "text-white",
    link: "hover:text-[#5FA8FF]",
    active: "bg-[#2F80ED]/20 text-[#5FA8FF]",
    underline: "bg-[#2F80ED]",
    btn: "bg-gradient-to-br from-[#2F80ED] to-[#0B3FA8] text-white font-semibold hover:-translate-y-0.5 hover:shadow-[0_8px_20px_#2F80ED88]",
    signup: "hover:text-[#5FA8FF]",
    signupActive: "text-[#5FA8FF]",
    mobileBox: "bg-[#071A4D] border-[#0B3FA8]",
    mobileBtn: "border-[#0B3FA8] text-white",
    dot: "border-[#071A4D]",
  },
  orange: {
    barFloat: "bg-white/85 backdrop-blur-lg border-[#EEE] shadow-lg",
    text: "text-[#1F2937]",
    link: "hover:text-[#FF8A00]",
    active: "bg-[#FFF1E0] text-[#FF8A00]",
    underline: "bg-[#FF8A00]",
    btn: "bg-[#FF8A00] text-white font-semibold hover:-translate-y-0.5 hover:shadow-[0_8px_20px_#FF8A0066]",
    signup: "hover:text-[#FF8A00]",
    signupActive: "text-[#FF8A00]",
    mobileBox: "bg-white border-[#EEE]",
    mobileBtn: "border-[#EEE] text-[#1F2937]",
    dot: "border-white",
  },
};
const T = THEMES[THEME];
const ACCENT_TEXT = THEME === "blue" ? "text-[#5FA8FF]" : "text-[#FF8A00]";

// Menu items: [text, route, icon]
// Visitors and job seekers
const publicMenu = [
  ["Home", "/", Home],
  ["Find Jobs", "/jobs", Briefcase],
  ["Companies", "/companies", Building2],
  ["Resume", "/resume-builder", FileCheck],
  ["Help", "/help", HelpCircle],
];

const userMenu = [...publicMenu, ["Messages", "/messages", MessageCircle]];

// Admin (recruiter) only
const adminMenu = [
  ["Interviews", "/admin", Calendar],
  ["Live", "/admin/live", Radio],
  ["Applications", "/admin/applications", FileText],
  ["Jobs", "/admin/jobs", Briefcase],
  ["Messages", "/admin/messages", MessageCircle],
  ["Contact", "/admin/contact", Mail],
];

// Phone bottom bar ("bell" = the NotificationBell component)
// Items are picked by route, so adding a new top menu item never shifts the phone bar
const pick = (menu, routes) => routes.map((to) => menu.find((m) => m[1] === to)).filter(Boolean);
const visitorBottom = pick(publicMenu, ["/", "/jobs", "/companies", "/help"]);
// Job seeker: Home, Find Jobs, Companies, Messages, Help (the bell is in the top bar)
const userBottom = pick(userMenu, ["/", "/jobs", "/companies", "/messages", "/help"]);
const adminBottom = adminMenu.filter(([text]) => text !== "Messages");

// Routes that should highlight a menu item
const isActive = (route, path) =>
  route === "/" ? path === "/" : path === route || (route === "/jobs" && path === "/search");

// Read the logged in user from localStorage (null if nobody is logged in)
function getLoggedInUser() {
  try {
    return JSON.parse(localStorage.getItem("loggedInUser"));
  } catch {
    return null;
  }
}

// true on laptop/desktop screens (1024px and wider)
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

// Small red number on top of an icon
function UnreadDot({ n }) {
  if (!n) return null;
  return (
    <span className="absolute -right-2.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white">
      {n > 9 ? "9+" : n}
    </span>
  );
}

// One navbar used on every page (floating pill on top + bottom bar on phone).
export default function Navbar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(getLoggedInUser());
  const isDesktop = useIsDesktop();

  const isAdmin = user?.role === "ADMIN";
  const unreadChats = useChatUnread(!!user && !isAdmin);
  const menu = isAdmin ? adminMenu : user ? userMenu : publicMenu;
  const bottom = isAdmin ? adminBottom : user ? userBottom : visitorBottom;
  // pages of the bottom bar, in order (used for swiping left / right on a phone)
  const tabRoutes = bottom.filter((item) => item !== "bell").map((item) => item[1]);
  const tabKey = tabRoutes.join("|");
  const initial = (user?.fullName || user?.name || "U").trim().charAt(0).toUpperCase();

  // Login/logout ke baad navbar apne aap update ho
  useEffect(() => {
    const sync = () => setUser(getLoggedInUser());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("auth-change", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("auth-change", sync);
    };
  }, [pathname]);

  // Phone: swipe left = next page of the bottom bar, swipe right = previous page
  useEffect(() => {
    if (isDesktop) return;
    const index = tabKey.split("|").indexOf(pathname);
    if (index === -1) return;
    const routes = tabKey.split("|");

    let startX = 0;
    let startY = 0;
    let armed = false;

    // do not swipe inside text boxes, sliders or anything that scrolls sideways (tables, tabs, chips)
    const blocked = (node) => {
      for (let el = node; el && el !== document.body; el = el.parentElement) {
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable) return true;
        if (el.dataset && el.dataset.noSwipe !== undefined) return true;
        const overflowX = getComputedStyle(el).overflowX;
        if ((overflowX === "auto" || overflowX === "scroll") && el.scrollWidth > el.clientWidth) return true;
      }
      return false;
    };

    const onStart = (e) => {
      const t = e.touches[0];
      // ignore the screen edges (the phone uses them for its own back gesture)
      armed = e.touches.length === 1 && t.clientX > 24 && t.clientX < window.innerWidth - 24 && !blocked(e.target);
      startX = t.clientX;
      startY = t.clientY;
    };

    const onEnd = (e) => {
      if (!armed) return;
      armed = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      if (Math.abs(dx) < 80 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      const next = index + (dx < 0 ? 1 : -1);
      if (next >= 0 && next < routes.length) navigate(routes[next]);
    };

    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchend", onEnd);
    };
  }, [isDesktop, pathname, tabKey, navigate]);

  const handleLogout = () => {
    localStorage.removeItem("loggedInUser");
    localStorage.removeItem("token"); localStorage.removeItem("applications"); localStorage.removeItem("savedJobs");
    window.dispatchEvent(new Event("auth-change"));
    setUser(null);
    navigate("/");
  };

  const linkClass = (route) =>
    `group relative block py-1 rounded-xl transition-colors duration-300 ${
      isAdmin ? "px-2 xl:px-3" : "px-3 xl:px-5"
    } ${
      isActive(route, pathname) ? T.active : T.link
    }`;

  return (
    <>
      {/* spacer: fixed navbar ki jagah reserve karta hai */}
      <div className="h-[90px]" aria-hidden />

      <header className="fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3">
        <nav
          className={`relative flex h-16 w-full max-w-7xl items-center justify-between rounded-full border px-4 sm:px-6 md:px-8 ${T.text} ${T.barFloat}`}
        >
          <Link
            to={isAdmin ? "/admin" : "/"}
            className="flex shrink-0 items-center gap-2 sm:gap-3 whitespace-nowrap text-2xl sm:text-3xl xl:text-4xl font-bold transition-transform duration-300 hover:scale-105"
          >
            <img src={logo} alt="CareerHub logo" className="h-9 w-9 sm:h-10 sm:w-10 object-contain" />
            <span>CareerHub</span>
          </Link>

          {/* Laptop menu: icon + name */}
          <ul
            className={`hidden lg:flex flex-1 min-w-0 items-center justify-center mx-4 font-medium whitespace-nowrap ${
              isAdmin ? "gap-0 xl:gap-2" : "gap-4 xl:gap-10"
            }`}
          >
            {menu.map(([text, to, Icon]) => (
              <li key={text}>
                <Link to={to} className={linkClass(to)}>
                  <span className="flex flex-col items-center gap-1 text-xs xl:text-sm">
                    <span className="relative">
                      <Icon size={20} />
                      {to === "/messages" && <UnreadDot n={unreadChats} />}
                    </span>
                    {text}
                  </span>
                  {!isActive(to, pathname) && (
                    <span className={`absolute bottom-0 left-1/2 h-[2px] w-0 -translate-x-1/2 transition-all duration-300 group-hover:w-3/5 ${T.underline}`} />
                  )}
                </Link>
              </li>
            ))}
          </ul>

          <div className="flex shrink-0 items-center gap-2 sm:gap-4 xl:gap-5 whitespace-nowrap">
            {user ? (
              <>
                {/* Bell on top for everyone (phone + laptop) */}
                <NotificationBell />

                {/* Messages icon on top: admin phone only (job seekers have Messages in the bottom bar / laptop menu) */}
                {isAdmin && (
                  <Link
                    to="/admin/messages"
                    aria-label="Messages"
                    className="lg:hidden grid h-10 w-10 place-items-center"
                  >
                    <MessageCircle size={24} />
                  </Link>
                )}

                {isAdmin ? (
                  <>
                    <span className={`hidden sm:block rounded-full border border-current px-3 py-1 text-xs font-semibold ${T.signupActive}`}>
                      Admin
                    </span>
                    <button
                      onClick={handleLogout}
                      aria-label="Logout"
                      className="lg:hidden grid h-10 w-10 place-items-center text-red-400"
                    >
                      <LogOut size={22} />
                    </button>
                    <button
                      onClick={handleLogout}
                      className={`hidden lg:flex items-center gap-2 ${T.btn} px-5 py-2.5 rounded-full transition-all duration-300`}
                    >
                      <LogOut size={18} />
                      Logout
                    </button>
                  </>
                ) : (
                  /* Profile circle: opens the Profile page (Dashboard, Messages, Contact, Settings and Logout are there) */
                  <Link
                    to="/profile"
                    aria-label="Profile"
                    className="relative grid h-10 w-10 sm:h-12 sm:w-12 shrink-0 place-items-center rounded-full bg-slate-400 text-lg font-bold text-white transition-transform duration-300 hover:scale-110"
                  >
                    {user.photo ? (
                      <img src={user.photo} alt="Profile" className="h-full w-full rounded-full object-cover" />
                    ) : (
                      initial
                    )}
                    <span className={`absolute top-0 right-0 w-3 h-3 rounded-full bg-green-500 border-2 ${T.dot}`} />
                  </Link>
                )}
              </>
            ) : (
              <>
                <Link
                  to="/signup"
                  className={`font-medium transition-colors ${pathname === "/signup" ? T.signupActive : T.signup}`}
                >
                  Sign Up
                </Link>
                <Link to="/login" className={`${T.btn} px-5 sm:px-9 py-2.5 sm:py-3 rounded-full transition-all duration-300`}>Login</Link>

                {/* visitors: the profile circle opens the login page */}
                <Link
                  to="/login"
                  aria-label="Profile"
                  className="relative hidden h-12 w-12 shrink-0 rounded-full bg-slate-400 sm:block transition-transform duration-300 hover:scale-110"
                />
              </>
            )}
          </div>
        </nav>
      </header>

      {/* Phone bottom bar (LinkedIn style) */}
      <nav
        className={`lg:hidden fixed inset-x-0 bottom-0 z-50 flex justify-around border-t pb-[env(safe-area-inset-bottom)] ${T.mobileBox}`}
      >
        {bottom.map((item) =>
          item === "bell" ? (
            <div
              key="bell"
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] ${T.text}`}
            >
              <NotificationBell placeUp />
              <span className="opacity-70">Notifications</span>
            </div>
          ) : (
            <Link
              key={item[0]}
              to={item[1]}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] ${
                isActive(item[1], pathname) ? ACCENT_TEXT : `${T.text} opacity-70`
              }`}
            >
              {(() => {
                const Icon = item[2];
                return (
                  <span className="relative">
                    <Icon size={22} />
                    {item[1] === "/messages" && <UnreadDot n={unreadChats} />}
                  </span>
                );
              })()}
              <span>{item[0]}</span>
            </Link>
          )
        )}
      </nav>
    </>
  );
}