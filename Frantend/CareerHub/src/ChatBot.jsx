import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { MessageCircle, Send, X, ChevronRight } from "lucide-react";
import logo from "./assets/careerhub-icon.png";
import { getReply } from "./BotBrain.jsx";

// Floating "CareerHub Support" chat. It answers automatically and instantly.
// Mounted once in App.jsx; hidden on admin pages, the interview call and the Messages page.

const STORE = "ch_support_chat";
const NUDGE = "ch_support_nudge";
const HIDDEN_ON = ["/admin", "/interview", "/messages"];

const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem("loggedInUser"));
  } catch {
    return null;
  }
};

const loadSaved = () => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORE));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

const nowTime = () => new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

function TypingDots() {
  return (
    <div className="flex items-end gap-2">
      <img src={logo} alt="" className="h-7 w-7 shrink-0 rounded-full bg-white p-1 ring-1 ring-[#D7E3FB]" />
      <div className="flex gap-1 rounded-2xl rounded-bl-md border border-[#E1E9FA] bg-white px-4 py-3">
        {[0, 150, 300].map((d) => (
          <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: `${d}ms` }} />
        ))}
      </div>
    </div>
  );
}

export default function ChatBot() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(loadSaved);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [nudge, setNudge] = useState(false);

  const listRef = useRef(null);
  const inputRef = useRef(null);
  const timers = useRef([]);
  const idRef = useRef(0);

  const hidden = HIDDEN_ON.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORE, JSON.stringify(messages.slice(-40)));
    } catch {
      // storage full or blocked: the chat still works
    }
  }, [messages]);

  useEffect(() => {
    const box = listRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [messages, typing, open]);

  // small "Need help?" bubble, once per browser session
  useEffect(() => {
    if (hidden || sessionStorage.getItem(NUDGE)) return undefined;
    const t = setTimeout(() => {
      setNudge(true);
      sessionStorage.setItem(NUDGE, "1");
    }, 6000);
    return () => clearTimeout(t);
  }, [hidden]);

  // phone: the chat is full screen, so lock the page behind it
  useEffect(() => {
    if (!open || window.innerWidth >= 1024) return undefined;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const botSay = (reply, delay = 700) => {
    setTyping(true);
    const t = setTimeout(() => {
      setTyping(false);
      setMessages((m) => [
        ...m,
        { id: `${Date.now()}-${++idRef.current}`, from: "bot", text: reply.text, links: reply.links || [], chips: reply.chips || [], time: nowTime() },
      ]);
    }, delay);
    timers.current.push(t);
  };

  const openChat = () => {
    setOpen(true);
    setNudge(false);
    if (messages.length === 0 && !typing) {
      const user = getUser();
      botSay(getReply("hello", { name: user?.fullName, loggedIn: !!user }), 450);
    }
    setTimeout(() => inputRef.current?.focus(), 150);
  };

  const send = (text) => {
    const value = String(text ?? input).trim();
    if (!value || typing) return;
    const user = getUser();
    setInput("");
    setMessages((m) => [...m, { id: `${Date.now()}-${++idRef.current}`, from: "me", text: value, time: nowTime() }]);
    const reply = getReply(value, { name: user?.fullName, loggedIn: !!user && !!localStorage.getItem("token") });
    botSay(reply, 550 + Math.min(value.length * 12, 700));
  };

  const goTo = (to) => {
    if (window.innerWidth < 1024) setOpen(false);
    navigate(to);
  };

  const clearChat = () => {
    timers.current.forEach(clearTimeout);
    setTyping(false);
    setMessages([]);
    sessionStorage.removeItem(STORE);
    const user = getUser();
    botSay(getReply("hello", { name: user?.fullName, loggedIn: !!user }), 300);
  };

  if (hidden) return null;

  const lastBot = [...messages].reverse().find((m) => m.from === "bot");
  const chipsToShow = !typing && messages.length && messages[messages.length - 1].from === "bot" ? lastBot?.chips || [] : [];

  return (
    <>
      {/* floating button */}
      {!open && (
        <div className="fixed bottom-20 right-4 z-40 flex flex-col items-end gap-2 lg:bottom-6 lg:right-6">
          {nudge && (
            <button
              type="button"
              onClick={openChat}
              className="max-w-[220px] rounded-2xl rounded-br-md border border-[#D7E3FB] bg-white px-4 py-2.5 text-left text-sm font-medium text-[#071A4D] shadow-lg"
            >
              Need help? Ask me anything 👋
            </button>
          )}
          <button
            type="button"
            onClick={openChat}
            aria-label="Open support chat"
            className="relative grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-[#2F80ED] to-[#0B3FA8] text-white shadow-xl transition hover:scale-105 active:scale-95"
          >
            <MessageCircle size={26} />
            <span className="absolute right-0 top-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-green-500" />
          </button>
        </div>
      )}

      {/* chat window */}
      {open && (
        <section
          role="dialog"
          aria-label="CareerHub Support chat"
          className="fixed inset-0 z-[70] flex flex-col bg-[#F3F6FB] lg:inset-auto lg:bottom-6 lg:right-6 lg:h-[560px] lg:w-[380px] lg:overflow-hidden lg:rounded-2xl lg:border lg:border-[#D7E3FB] lg:shadow-2xl"
        >
          <header className="flex items-center gap-3 bg-gradient-to-br from-[#2F80ED] to-[#0B3FA8] px-4 py-3 pt-[calc(0.75rem+env(safe-area-inset-top))] text-white lg:pt-3">
            <img src={logo} alt="" className="h-10 w-10 rounded-full bg-white p-1.5" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">CareerHub Support</p>
              <p className="flex items-center gap-1.5 text-xs text-blue-100">
                <span className="h-2 w-2 rounded-full bg-green-400" /> Online, replies instantly
              </p>
            </div>
            <button type="button" onClick={clearChat} className="rounded-full px-3 py-1 text-xs font-semibold text-blue-100 hover:bg-white/15">
              New chat
            </button>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/15">
              <X size={20} />
            </button>
          </header>

          <div ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-4">
            {messages.map((m) =>
              m.from === "me" ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[82%]">
                    <p className="whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-[#2F80ED] px-4 py-2.5 text-[15px] leading-6 text-white">{m.text}</p>
                    <p className="mt-1 pr-1 text-right text-[11px] text-slate-400">{m.time}</p>
                  </div>
                </div>
              ) : (
                <div key={m.id} className="flex items-end gap-2">
                  <img src={logo} alt="" className="h-7 w-7 shrink-0 rounded-full bg-white p-1 ring-1 ring-[#D7E3FB]" />
                  <div className="max-w-[84%]">
                    <p className="whitespace-pre-wrap break-words rounded-2xl rounded-bl-md border border-[#E1E9FA] bg-white px-4 py-2.5 text-[15px] leading-6 text-slate-800">{m.text}</p>
                    {m.links?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {m.links.map((l) => (
                          <button
                            key={l.to + l.label}
                            type="button"
                            onClick={() => goTo(l.to)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#2F80ED] bg-white px-3 py-1.5 text-sm font-semibold text-[#2F80ED] transition hover:bg-[#2F80ED] hover:text-white"
                          >
                            {l.label} <ChevronRight size={14} />
                          </button>
                        ))}
                      </div>
                    )}
                    <p className="mt-1 pl-1 text-[11px] text-slate-400">{m.time}</p>
                  </div>
                </div>
              )
            )}

            {typing && <TypingDots />}

            {chipsToShow.length > 0 && (
              <div className="flex flex-wrap gap-2 pl-9">
                {chipsToShow.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => send(c)}
                    className="rounded-full bg-[#EAF2FF] px-3 py-1.5 text-sm font-medium text-[#0B3FA8] transition hover:bg-[#2F80ED] hover:text-white"
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="flex items-center gap-2 border-t border-[#E1E9FA] bg-white p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:pb-3"
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={300}
              placeholder="Type your question..."
              className="h-11 min-w-0 flex-1 rounded-full bg-[#EEF3F8] px-4 text-[15px] outline-none ring-1 ring-transparent focus:bg-white focus:ring-[#2F80ED]"
            />
            <button
              type="submit"
              disabled={!input.trim() || typing}
              aria-label="Send"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#2F80ED] text-white transition hover:bg-[#0B3FA8] disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <Send size={18} />
            </button>
          </form>
        </section>
      )}
    </>
  );
}