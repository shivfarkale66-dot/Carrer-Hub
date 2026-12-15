import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft, Check, CheckCheck, Clock, Download, FileText, Paperclip, Search, Send,
} from "lucide-react";
import Navbar from "./Navbar.jsx";
import { authJson } from "./Authfetch.js";

const MAX_FILE_SIZE = 1024 * 1024;
const POLL_MS = 3000;

const AVATARS = [
  "bg-[#2F80ED]", "bg-[#0B3FA8]", "bg-[#0E7490]", "bg-[#6D28D9]", "bg-[#047857]",
  "bg-[#B45309]", "bg-[#BE123C]", "bg-[#4338CA]", "bg-[#0F766E]", "bg-[#1D4ED8]",
];

const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem("loggedInUser"));
  } catch {
    return null;
  }
};

const fileSize = (bytes) => {
  const kb = (bytes || 0) / 1024;
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(kb))} KB`;
};

const clock = (iso) => {
  const d = new Date(iso);
  return isNaN(d) ? "" : d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
};

const sameDay = (a, b) => a.toDateString() === b.toDateString();

const dayLabel = (iso) => {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (sameDay(d, today)) return "Today";
  if (sameDay(d, yesterday)) return "Yesterday";
  return d.toLocaleDateString([], { day: "numeric", month: "short", year: d.getFullYear() === today.getFullYear() ? undefined : "numeric" });
};

const listStamp = (iso) => {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const today = new Date();
  if (sameDay(d, today)) return clock(iso);
  const days = Math.floor((today - d) / 86400000);
  if (days < 7) return d.toLocaleDateString([], { weekday: "short" });
  return d.toLocaleDateString([], { day: "numeric", month: "short" });
};

const withFlags = (chat) => {
  const real = chat.messages.filter((m) => !m.pending);
  const request = real.find((m) => m.type === "resume-request");
  return {
    ...chat,
    resumeAsked: !!request,
    resumeSent: !!request && real.some((m) => m.from === "me" && m.hasFile && m.id > request.id),
  };
};

const toChat = (c) =>
  withFlags({
    id: c.id,
    name: c.name,
    role: c.role,
    color: AVATARS[c.id % AVATARS.length],
    messages: c.messages,
  });

const lastRealId = (chat) => {
  const real = chat.messages.filter((m) => !m.pending);
  return real.length ? real[real.length - 1].id : 0;
};

const unreadCount = (chat, seenMap) => {
  const seen = seenMap[chat.id] || 0;
  return chat.messages.filter((m) => !m.pending && m.from === "them" && m.id > seen).length;
};

function saveToDisk(dataUrl, name) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = name || "file";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function Avatar({ name, color, size = "h-12 w-12 text-lg" }) {
  return (
    <div className={`${color} ${size} shrink-0 rounded-full flex items-center justify-center text-white font-semibold`}>
      {(name || "?")[0].toUpperCase()}
    </div>
  );
}

export default function Messages() {
  const [user] = useState(getUser);
  const [searchParams] = useSearchParams();
  const wanted = Number(searchParams.get("company")) || null;

  const seenKey = `ch_chat_seen_${user?.gmail || "me"}`;
  const [seenMap, setSeenMap] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(seenKey)) || {};
    } catch {
      return {};
    }
  });

  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState(wanted);
  const [mobileChat, setMobileChat] = useState(Boolean(wanted));
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("all");
  const [companies, setCompanies] = useState([]);
  const [pickedId, setPickedId] = useState(null);
  const includeId = pickedId || wanted;
  const [error, setError] = useState("");
  const [typingId, setTypingId] = useState(null);
  const [sending, setSending] = useState(false);

  const messagesRef = useRef(null);
  const fileRef = useRef(null);
  const inputRef = useRef(null);
  const timers = useRef([]);
  const tempId = useRef(0);

  const active = chats.find((chat) => chat.id === activeId);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (!user) return;
    authJson("/api/companies")
      .then((list) => setCompanies(Array.isArray(list) ? list : []))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    authJson(`/api/chats${includeId ? `?include=${includeId}` : ""}`)
      .then((list) => {
        if (!alive) return;
        const mapped = (list || []).map(toChat);
        setChats(mapped);
        setActiveId((current) => current ?? (window.innerWidth >= 1024 ? mapped[0]?.id ?? null : null));
      })
      .catch((e) => alive && setError(e.message || "Could not load your messages."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [user, includeId]);

  useEffect(() => {
    if (!user) return;
    const signature = (list) =>
      JSON.stringify(list.map((c) => [c.id, c.messages.length, c.messages.at(-1)?.id, c.messages.at(-1)?.seen]));
    const timer = setInterval(async () => {
      if (document.hidden || typingId || sending) return;
      try {
        const list = await authJson(`/api/chats${includeId ? `?include=${includeId}` : ""}`);
        const mapped = (list || []).map(toChat);
        setChats((current) => (signature(current) === signature(mapped) ? current : mapped));
      } catch {}
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [user, includeId, typingId, sending]);

  const markSeen = useCallback(
    (chat) => {
      if (!chat) return;
      const id = lastRealId(chat);
      setSeenMap((current) => {
        if ((current[chat.id] || 0) >= id) return current;
        const next = { ...current, [chat.id]: id };
        try {
          localStorage.setItem(seenKey, JSON.stringify(next));
        } catch {}
        return next;
      });
    },
    [seenKey]
  );

  useEffect(() => {
    if (active && !document.hidden) markSeen(active);
  }, [active, markSeen]);

  useEffect(() => {
    const box = messagesRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [activeId, active?.messages.length, typingId]);

  useEffect(() => {
    const box = inputRef.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${Math.min(box.scrollHeight, 120)}px`;
  }, [draft, activeId]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const visibleChats = useMemo(() => {
    const text = search.trim().toLowerCase();
    return chats.filter(
      (chat) =>
        (!text || chat.name.toLowerCase().includes(text)) &&
        (tab === "all" || unreadCount(chat, seenMap) > 0)
    );
  }, [chats, search, tab, seenMap]);

  const totalUnread = useMemo(
    () => chats.reduce((sum, chat) => sum + (unreadCount(chat, seenMap) > 0 ? 1 : 0), 0),
    [chats, seenMap]
  );

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const patchChat = (chatId, fn) => {
    setChats((current) => {
      const target = current.find((c) => c.id === chatId);
      if (!target) return current;
      const updated = withFlags({ ...target, messages: fn(target.messages) });
      return [updated, ...current.filter((c) => c.id !== chatId)];
    });
  };

  const pushMessage = (chatId, message, replaceTemp) => {
    patchChat(chatId, (messages) => {
      const base = replaceTemp ? messages.filter((m) => m.id !== replaceTemp) : messages;
      return base.some((m) => m.id === message.id) ? base : [...base, message];
    });
  };

  const dropTemp = (chatId, id) => {
    setChats((current) =>
      current.map((c) => (c.id === chatId ? withFlags({ ...c, messages: c.messages.filter((m) => m.id !== id) }) : c))
    );
  };

  const companyReply = (chatId, reply) => {
    if (!reply) return;
    setTypingId(chatId);
    const timer = setTimeout(() => {
      setTypingId((current) => (current === chatId ? null : current));
      pushMessage(chatId, reply);
    }, 1200);
    timers.current.push(timer);
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    const text = draft.trim();
    if (!text || !active || sending) return;

    const chatId = activeId;
    const id = `tmp-${++tempId.current}`;
    pushMessage(chatId, {
      id, from: "me", type: "text", text, hasFile: false, pending: true, createdAt: new Date().toISOString(),
    });
    setDraft("");
    setSending(true);
    try {
      const res = await authJson(`/api/chats/${chatId}/messages`, {
        method: "POST",
        body: JSON.stringify({ text }),
      });
      pushMessage(chatId, res.message, id);
      setError("");
      companyReply(chatId, res.reply);
    } catch (err) {
      dropTemp(chatId, id);
      setDraft(text);
      setError(err.message || "Could not send the message.");
    } finally {
      setSending(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey && window.innerWidth >= 1024) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !active) return;

    if (file.size > MAX_FILE_SIZE) {
      setError("Please choose a file under 1 MB.");
      return;
    }

    const chatId = activeId;
    const reader = new FileReader();
    reader.onerror = () => setError("Could not read this file.");
    reader.onload = async () => {
      const id = `tmp-${++tempId.current}`;
      pushMessage(chatId, {
        id, from: "me", type: "file", name: file.name, size: file.size, hasFile: true, pending: true,
        createdAt: new Date().toISOString(),
      });
      setSending(true);
      try {
        const res = await authJson(`/api/chats/${chatId}/files`, {
          method: "POST",
          body: JSON.stringify({ name: file.name, size: file.size, data: reader.result }),
        });
        pushMessage(chatId, res.message, id);
        setError("");
        companyReply(chatId, res.reply);
      } catch (err) {
        dropTemp(chatId, id);
        setError(err.message || "Could not send the file.");
      } finally {
        setSending(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const downloadFile = async (message) => {
    if (message.pending) return;
    try {
      const d = await authJson(`/api/chats/messages/${message.id}/file`);
      saveToDisk(d.data, d.name || message.name);
      setError("");
    } catch (err) {
      setError(err.message || "Could not download the file.");
    }
  };

  const searchText = search.trim().toLowerCase();
  const otherCompanies = searchText
    ? companies.filter((c) => c.name.toLowerCase().includes(searchText) && !chats.some((chat) => chat.id === c.id))
    : [];

  const startChat = (company) => {
    setPickedId(company.id);
    setActiveId(company.id);
    setMobileChat(true);
    setSearch("");
    setError("");
  };

  const openChat = (chat) => {
    setActiveId(chat.id);
    setMobileChat(true);
    setError("");
    markSeen(chat);
  };

  const lastMine = active ? [...active.messages].reverse().find((m) => m.from === "me" && !m.pending) : null;

  const renderThread = () => {
    const out = [];
    let prev = null;
    active.messages.forEach((message, i) => {
      const next = active.messages[i + 1];
      if (!prev || !sameDay(new Date(prev.createdAt), new Date(message.createdAt))) {
        out.push(
          <div key={`day-${message.id}`} className="flex items-center gap-3 py-3">
            <span className="h-px flex-1 bg-slate-200" />
            <span className="text-xs font-semibold text-slate-500">{dayLabel(message.createdAt)}</span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>
        );
      }

      const mine = message.from === "me";
      const startsGroup = !prev || prev.from !== message.from || !sameDay(new Date(prev.createdAt), new Date(message.createdAt));
      const endsGroup = !next || next.from !== message.from || !sameDay(new Date(next.createdAt), new Date(message.createdAt));

      out.push(
        <div key={message.id} className={`flex items-end gap-2 ${mine ? "justify-end" : "justify-start"} ${startsGroup ? "mt-3" : "mt-0.5"}`}>
          {!mine && (
            <div className="w-8 shrink-0">
              {endsGroup && <Avatar name={active.name} color={active.color} size="h-8 w-8 text-sm" />}
            </div>
          )}

          <div className={`max-w-[78%] sm:max-w-[65%] ${mine ? "items-end" : "items-start"} flex flex-col`}>
            {startsGroup && !mine && (
              <span className="mb-1 ml-1 text-xs font-semibold text-slate-600">{active.name}</span>
            )}

            <div
              className={`px-4 py-2.5 text-[15px] leading-6 break-words ${
                mine
                  ? "bg-[#2F80ED] text-white rounded-2xl rounded-br-md"
                  : "bg-white text-slate-800 border border-slate-200 rounded-2xl rounded-bl-md"
              } ${message.pending ? "opacity-70" : ""}`}
            >
              {message.type === "file" ? (
                <button
                  type="button"
                  onClick={() => downloadFile(message)}
                  className="flex items-center gap-3 text-left"
                >
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${mine ? "bg-white/20" : "bg-[#EAF2FF] text-[#2F80ED]"}`}>
                    <FileText size={20} />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{message.name}</span>
                    <span className={`flex items-center gap-1 text-xs ${mine ? "text-blue-100" : "text-slate-500"}`}>
                      {fileSize(message.size)} <Download size={12} /> Download
                    </span>
                  </span>
                </button>
              ) : (
                <p className="whitespace-pre-wrap">{message.text}</p>
              )}

              {message.type === "resume-request" &&
                (active.resumeSent ? (
                  <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-emerald-600">
                    <Check size={14} /> Resume sent
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#2F80ED] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#0B3FA8] transition"
                  >
                    <Paperclip size={14} /> Send Resume
                  </button>
                ))}
            </div>

            {endsGroup && (
              <div className="mt-1 flex items-center gap-1 px-1 text-[11px] text-slate-400">
                <span>{clock(message.createdAt)}</span>
                {mine && message.pending && <Clock size={12} />}
                {mine && !message.pending && message.id === lastMine?.id && (
                  message.seen ? (
                    <span className="flex items-center gap-0.5 font-semibold text-[#2F80ED]">
                      <CheckCheck size={14} /> Seen
                    </span>
                  ) : (
                    <span className="flex items-center gap-0.5">
                      <Check size={14} /> Sent
                    </span>
                  )
                )}
              </div>
            )}
          </div>
        </div>
      );
      prev = message;
    });
    return out;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FB] text-slate-800">
      <Navbar />

      <main className="flex-1 px-0 sm:px-4 md:px-10 sm:py-6">
        <div className="mx-auto max-w-6xl">
          <div className="grid h-[calc(100dvh-150px)] min-h-[460px] overflow-hidden bg-white sm:rounded-2xl border-y sm:border border-slate-200 shadow-sm lg:grid-cols-[360px_1fr]">

            <aside className={`min-h-0 flex-col border-r border-slate-200 lg:flex ${mobileChat ? "hidden" : "flex"}`}>
              <div className="px-5 pt-5 pb-3">
                <h1 className="text-xl font-bold text-[#071A4D]">Messaging</h1>

                <div className="relative mt-3">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    name="chat-search"
                    autoComplete="off"
                    placeholder="Search messages or companies"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full rounded-md bg-[#EEF3F8] py-2.5 pl-9 pr-3 text-sm outline-none ring-1 ring-transparent focus:bg-white focus:ring-[#2F80ED]"
                  />
                </div>

                <div className="mt-3 flex gap-2">
                  {[["all", "All"], ["unread", `Unread${totalUnread ? ` (${totalUnread})` : ""}`]].map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTab(key)}
                      className={`rounded-full border px-4 py-1 text-sm font-semibold transition ${
                        tab === key
                          ? "border-[#2F80ED] bg-[#2F80ED] text-white"
                          : "border-slate-300 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto border-t border-slate-100">
                {loading && <p className="p-5 text-sm text-slate-500">Loading chats...</p>}

                {!loading && chats.length === 0 && (
                  <p className="p-5 text-sm text-slate-500">
                    No conversations yet. Apply for a job, or open a{" "}
                    <Link to="/companies" className="font-semibold text-[#2F80ED] underline">company</Link>{" "}
                    and press Message.
                  </p>
                )}

                {!loading && chats.length > 0 && visibleChats.length === 0 && otherCompanies.length === 0 && (
                  <p className="p-5 text-sm text-slate-500">
                    {tab === "unread" && !searchText ? "You're all caught up." : "No chats found."}
                  </p>
                )}

                {visibleChats.map((chat) => {
                  const real = chat.messages.filter((m) => !m.pending);
                  const last = real[real.length - 1];
                  const unread = unreadCount(chat, seenMap);
                  const preview = typingId === chat.id
                    ? "Typing..."
                    : !last
                    ? "Say hello"
                    : `${last.from === "me" ? "You: " : ""}${last.type === "file" ? `📎 ${last.name}` : last.text}`;

                  return (
                    <button
                      key={chat.id}
                      onClick={() => openChat(chat)}
                      className={`flex w-full items-center gap-3 border-l-4 px-4 py-3 text-left transition hover:bg-slate-50 ${
                        activeId === chat.id ? "border-l-[#2F80ED] bg-[#EAF2FF]" : "border-l-transparent"
                      }`}
                    >
                      <Avatar name={chat.name} color={chat.color} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className={`truncate ${unread ? "font-bold text-slate-900" : "font-semibold text-slate-800"}`}>
                            {chat.name}
                          </h3>
                          <span className={`shrink-0 text-xs ${unread ? "font-semibold text-[#2F80ED]" : "text-slate-400"}`}>
                            {last ? listStamp(last.createdAt) : ""}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <p className={`truncate text-sm ${unread ? "font-semibold text-slate-700" : "text-slate-500"}`}>
                            {preview}
                          </p>
                          {unread > 0 && (
                            <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-[#2F80ED] px-1.5 text-[11px] font-bold text-white">
                              {unread}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}

                {otherCompanies.length > 0 && (
                  <>
                    <p className="px-4 pt-4 pb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Other companies
                    </p>
                    {otherCompanies.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => startChat(c)}
                        className="flex w-full items-center gap-3 border-l-4 border-l-transparent px-4 py-3 text-left transition hover:bg-slate-50"
                      >
                        <Avatar name={c.name} color={AVATARS[c.id % AVATARS.length]} />
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate font-semibold">{c.name}</h3>
                          <p className="truncate text-sm text-slate-500">
                            {c.city ? `${c.city} \u2022 ` : ""}Tap to start a chat
                          </p>
                        </div>
                      </button>
                    ))}
                  </>
                )}
              </div>
            </aside>

            <section className={`min-h-0 min-w-0 flex-col lg:flex ${mobileChat ? "flex" : "hidden"}`}>
              {active ? (
                <>
                  <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
                    <button
                      type="button"
                      onClick={() => setMobileChat(false)}
                      aria-label="Back to chats"
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-600 hover:bg-slate-100 lg:hidden"
                    >
                      <ArrowLeft size={20} />
                    </button>

                    <Avatar name={active.name} color={active.color} size="h-11 w-11 text-base" />

                    <div className="min-w-0 flex-1">
                      <Link to={`/companies/${active.id}`} className="block truncate font-semibold text-slate-900 hover:text-[#2F80ED] hover:underline">
                        {active.name}
                      </Link>
                      <p className="truncate text-sm text-slate-500">
                        {typingId === active.id ? "Typing..." : active.role}
                      </p>
                    </div>
                  </div>

                  <div ref={messagesRef} className="min-h-0 flex-1 overflow-y-auto bg-[#F7F9FC] px-3 pb-4 sm:px-5">
                    {active.messages.length === 0 && (
                      <div className="flex h-full flex-col items-center justify-center text-center">
                        <Avatar name={active.name} color={active.color} size="h-20 w-20 text-3xl" />
                        <h3 className="mt-4 text-lg font-semibold text-slate-900">{active.name}</h3>
                        <p className="text-sm text-slate-500">{active.role}</p>
                        <p className="mt-4 max-w-xs text-sm text-slate-500">
                          Start the conversation. Introduce yourself and say which role you are interested in.
                        </p>
                      </div>
                    )}

                    {renderThread()}

                    {typingId === active.id && (
                      <div className="mt-3 flex items-end gap-2">
                        <Avatar name={active.name} color={active.color} size="h-8 w-8 text-sm" />
                        <div className="flex gap-1 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3">
                          {[0, 150, 300].map((d) => (
                            <span
                              key={d}
                              className="h-2 w-2 animate-bounce rounded-full bg-slate-400"
                              style={{ animationDelay: `${d}ms` }}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {error && (
                    <p className="border-t border-red-100 bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>
                  )}

                  <form onSubmit={handleSend} className="flex items-end gap-2 border-t border-slate-200 bg-white p-3 sm:p-4">
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg"
                      onChange={handleFile}
                      className="hidden"
                    />

                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      aria-label="Attach a file"
                      className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-[#EAF2FF] hover:text-[#2F80ED]"
                    >
                      <Paperclip size={20} />
                    </button>

                    <textarea
                      ref={inputRef}
                      rows={1}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={handleKey}
                      maxLength={2000}
                      placeholder="Write a message..."
                      className="max-h-[120px] min-h-11 flex-1 resize-none rounded-3xl bg-[#EEF3F8] px-4 py-2.5 text-[15px] outline-none ring-1 ring-transparent focus:bg-white focus:ring-[#2F80ED]"
                    />

                    <button
                      type="submit"
                      disabled={!draft.trim() || sending}
                      aria-label="Send"
                      className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#2F80ED] text-white transition hover:bg-[#0B3FA8] disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      <Send size={18} />
                    </button>
                  </form>
                </>
              ) : (
                <div className="m-auto px-6 text-center text-slate-500">
                  <p className="text-lg font-semibold text-slate-700">Your messages</p>
                  <p className="mt-1 text-sm">Select a chat to start messaging.</p>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}