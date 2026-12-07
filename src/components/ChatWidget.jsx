import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { MessageCircle, X, Send } from "lucide-react";

const CID_KEY = "codelearn_chat_conversation";
const HISTORY_KEY = "codelearn_chat_history";

const TOPIC_NAMES = {
  html: "HTML", css: "CSS", javascript: "JavaScript", js: "JavaScript", python: "Python", sql: "SQL",
  php: "PHP", java: "Java", c: "C", cpp: "C++", csharp: "C#", react: "React", typescript: "TypeScript",
  bootstrap: "Bootstrap", jquery: "jQuery", nodejs: "Node.js", git: "Git", mysql: "MySQL", xml: "XML",
};

function topicName(slug) {
  const k = slug.toLowerCase();
  if (TOPIC_NAMES[k]) return TOPIC_NAMES[k];
  if (k.length <= 3) return k.toUpperCase();
  return k.charAt(0).toUpperCase() + k.slice(1).replace(/-/g, " ");
}

// Konteks chat mengikuti halaman: beranda = tentang situs, /learn/:slug = topik itu, /playground = editor.
function getScope(pathname) {
  const m = pathname.match(/^\/learn\/([^/]+)/);
  if (m) {
    const slug = decodeURIComponent(m[1]);
    return { type: "topic", slug, name: topicName(slug), key: `topic:${slug}` };
  }
  if (pathname.startsWith("/playground")) return { type: "playground", name: "Playground", key: "playground" };
  return { type: "home", name: "CodeLearn", key: "home" };
}

function getWelcome(scope) {
  if (scope.type === "topic") {
    const n = scope.name;
    return {
      title: `Lagi belajar ${n}?`,
      text: `Tanya konsep, minta contoh kode, atau bahas error ${n}-mu.`,
      sub: `Fokus: ${n}`,
      suggestions: [
        `Jelaskan dasar-dasar ${n} untuk pemula`,
        `Beri contoh kode ${n} yang sederhana`,
        `Apa kesalahan umum pemula di ${n}?`,
        `Bagaimana cara latihan ${n} yang efektif?`,
      ],
    };
  }
  if (scope.type === "playground") {
    return {
      title: "Lagi di Playground?",
      text: "Tempel kodemu, atau tanyakan kenapa hasilnya belum sesuai.",
      sub: "Fokus: Playground",
      suggestions: ["Kenapa kodeku tidak jalan?", "Beri contoh kode kecil untuk dicoba", "Jelaskan pesan error ini"],
    };
  }
  return {
    title: "Halo, aku Q, asisten CodeLearn.",
    text: "Tanya soal situs ini: jalur belajar, cara kerja latihan dan kuis, atau mau mulai dari mana.",
    sub: "Tentang CodeLearn",
    suggestions: [
      "Apa saja yang bisa dipelajari di sini?",
      "Bagaimana cara kerja latihan dan kuis?",
      "Aku pemula, sebaiknya mulai dari mana?",
      "Apa bedanya Playground dengan materi?",
    ],
  };
}

function nowTime() {
  return new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

function generateConversationId() {
  const rand =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, "")
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `conv_${rand.slice(0, 30)}`;
}

// Riwayat dan sesi percakapan dipisah per konteks, jadi chat beranda tidak bercampur dengan chat HTML.
function loadConversationId(key) {
  const k = `${CID_KEY}:${key}`;
  let cid = localStorage.getItem(k);
  if (!cid) {
    cid = generateConversationId();
    localStorage.setItem(k, cid);
  }
  return cid;
}

function loadHistory(key) {
  try {
    const raw = localStorage.getItem(`${HISTORY_KEY}:${key}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveHistory(key, messages) {
  localStorage.setItem(`${HISTORY_KEY}:${key}`, JSON.stringify(messages.slice(-100)));
}

// Tinggi layar yang benar-benar terlihat pengguna. Saat browser/ekstensi mengambil
// screenshot full page, jendela dibuat setinggi seluruh halaman sehingga elemen
// `position: fixed; bottom` ikut turun ke footer. screen.availHeight tidak ikut
// berubah, jadi dipakai sebagai batas atas: bubble tetap di sudut kanan-bawah
// layar pertama (bagian atas halaman), bukan di footer.
function visibleHeight() {
  const ih = window.innerHeight;
  const sh = window.screen?.availHeight || ih;
  return Math.min(ih, sh);
}

function useVisibleHeight() {
  const [h, setH] = useState(() => visibleHeight());
  useEffect(() => {
    const update = () => setH(visibleHeight());
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return h;
}

function getPageContext() {
  const main = document.querySelector("main");
  const node = main || document.body;
  const content = (node.innerText || node.textContent || "").replace(/\s+/g, " ").trim();
  return {
    title: document.title,
    url: window.location.href,
    content: content.slice(0, 10000),
  };
}

export default function ChatWidget() {
  const { pathname } = useLocation();
  const scope = useMemo(() => getScope(pathname), [pathname]);
  const [open, setOpen] = useState(false);
  // key = scope.key: pindah konteks (beranda -> HTML) memuat chat yang sesuai, jendela tetap terbuka.
  return <ChatPanel key={scope.key} scope={scope} open={open} setOpen={setOpen} />;
}

function ChatPanel({ scope, open, setOpen }) {
  const welcome = getWelcome(scope);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState(() => loadHistory(scope.key));
  const [sending, setSending] = useState(false);
  const [streamingReply, setStreamingReply] = useState(null);
  const messagesRef = useRef(null);
  const viewH = useVisibleHeight();

  useEffect(() => {
    const el = messagesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, sending, streamingReply, open]);

  useEffect(() => {
    saveHistory(scope.key, messages);
  }, [messages, scope.key]);

  useEffect(() => {
    if (!streamingReply) return;
    const { count, full } = streamingReply;
    if (count >= full.length) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: full, time: streamingReply.time },
      ]);
      setStreamingReply(null);
      return;
    }
    const step = Math.max(1, Math.round(full.length / 260));
    const t = setTimeout(
      () =>
        setStreamingReply((p) => (p ? { ...p, count: Math.min(full.length, p.count + step) } : p)),
      9
    );
    return () => clearTimeout(t);
  }, [streamingReply]);

  const send = async (text) => {
    const message = (text ?? input).trim();
    if (!message || sending || streamingReply) return;
    setInput("");

    setMessages((prev) => [...prev, { role: "user", content: message, time: nowTime() }]);
    setSending(true);

    try {
      const res = await fetch("/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Makers-Conversation-Id": loadConversationId(scope.key),
        },
        body: JSON.stringify({
          message,
          pageContext: getPageContext(),
          scope: { type: scope.type, slug: scope.slug, name: scope.name },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

      const reply = data.reply || "...";
      setSending(false);
      setTimeout(() => setStreamingReply({ count: 0, full: reply, time: nowTime() }), 350);
    } catch (err) {
      setSending(false);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Terjadi kesalahan: ${err.message}`,
          time: nowTime(),
        },
      ]);
    }
  };

  return (
    <div
      className="pointer-events-none fixed right-0 top-0 z-50 flex flex-col items-end justify-end gap-3 p-5 font-sans"
      style={{ height: viewH }}
    >
      {open && (
        <div
          style={{ maxHeight: viewH - 112 }}
          className="pointer-events-auto w-[min(380px,calc(100vw-2.5rem))] h-[520px] flex flex-col bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-emerald-500 text-white">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                <MessageCircle size={18} />
              </div>
              <div>
                <p className="text-sm font-bold leading-tight">Q — Asisten Belajar</p>
                <p className="text-[11px] text-emerald-100 leading-tight">{welcome.sub}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup chat"
              className="p-1 rounded hover:bg-white/20"
            >
              <X size={18} />
            </button>
          </div>

          {/* Messages */}
          <div ref={messagesRef} className="flex-1 overflow-y-auto px-4 py-4 bg-slate-50 space-y-3">
            {messages.length === 0 && !sending ? (
              <div className="text-center text-slate-400 text-sm py-6">
                <p className="font-semibold text-slate-500">
                  {welcome.title}
                </p>
                <p className="mt-1 px-6">{welcome.text}</p>
                <div className="flex flex-col gap-2 items-stretch mt-5">
                  {welcome.suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => send(s)}
                      className="text-left text-[13px] bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50 active:scale-[0.98] transition rounded-full px-4 py-2"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, i) => (
                <div
                  key={i}
                  className={`max-w-[85%] px-3 py-2 text-sm rounded-2xl ${
                    m.role === "user"
                      ? "bg-emerald-500 text-white self-end ml-auto rounded-br-sm"
                      : "bg-white border border-slate-200 text-slate-800 self-start rounded-bl-sm"
                  }`}
                >
                  {m.role === "user" ? (
                    <span className="whitespace-pre-wrap">{m.content}</span>
                  ) : (
                    <div className="chat-md">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                    </div>
                  )}
                  {m.time && (
                    <p
                      className={`text-[10px] mt-1 ${
                        m.role === "user" ? "text-emerald-100" : "text-slate-400"
                      }`}
                    >
                      {m.time}
                    </p>
                  )}
                </div>
              ))
            )}
            {streamingReply && (
              <div className="max-w-[85%] px-3 py-2 text-sm rounded-2xl bg-white border border-slate-200 text-slate-800 self-start rounded-bl-sm">
                <div className="chat-md">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {streamingReply.full.slice(0, streamingReply.count) || "…"}
                  </ReactMarkdown>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">{streamingReply.time}</p>
              </div>
            )}
            {sending && (
              <div className="flex items-center gap-2 text-slate-400 text-sm px-1">
                <span className="flex items-center gap-1">
                  <span className="chat-dot" />
                  <span className="chat-dot" style={{ animationDelay: "150ms" }} />
                  <span className="chat-dot" style={{ animationDelay: "300ms" }} />
                </span>
                Q sedang mengetik
              </div>
            )}
          </div>

          {/* Input */}
          <div className="flex items-center gap-2 border-t border-slate-200 px-3 py-2.5">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") send();
              }}
              placeholder="Tulis pertanyaan..."
              className="flex-1 text-sm border border-slate-300 rounded-full px-4 py-2 outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="button"
              onClick={() => send()}
              disabled={sending || streamingReply || !input.trim()}
              aria-label="Kirim"
              className="w-9 h-9 shrink-0 rounded-full bg-emerald-500 text-white flex items-center justify-center hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Bubble */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Buka chat"
          className="pointer-events-auto w-14 h-14 rounded-full bg-emerald-500 text-white shadow-lg flex items-center justify-center hover:bg-emerald-600 transition-transform hover:scale-105"
        >
          <MessageCircle size={24} />
        </button>
      )}
    </div>
  );
}
