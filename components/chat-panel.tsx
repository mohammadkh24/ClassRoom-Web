
"use client";

import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { MessageCircle, Send, Wifi, WifiOff } from "lucide-react";

type ChatMessage = {
  id: string;
  senderId: string;
  senderName: string;
  message: string;
  sentAt: string;
};

export default function ChatPanel({
  meetingId,
  token,
}: {
  meetingId: string;
  token: string;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");

  const socketRef = useRef<Socket | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!meetingId || !token) return;

    const base =
      process.env.NEXT_PUBLIC_SOCKET_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://localhost:3000";

    const socket = io(`${base}/classroom`, {
      transports: ["websocket"],
      auth: { token },
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
      setError("");

      socket.emit("chat:join", { meetingId });
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    socket.on("connect_error", () => {
      setConnected(false);
      setError("اتصال به سرور چت برقرار نشد.");
    });

    socket.on("chat:history", (history: ChatMessage[]) => {
      setMessages(Array.isArray(history) ? history : []);
      setError("");
    });

    socket.on("chat:message", (message: ChatMessage) => {
      setMessages((prev) => [...prev, message]);
    });

    socket.on("chat:error", (payload) => {
      setError(payload?.message || "خطایی در چت رخ داد.");
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [meetingId, token]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  function send(e: React.FormEvent) {
    e.preventDefault();

    const message = text.trim();

    if (!message || !connected) return;

    socketRef.current?.emit("chat:send", { message });

    setText("");
  }

  return (
    <aside className="flex h-full min-h-[440px] flex-col border-r border-white/5 bg-[#0b1020]/80">
      <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
        <div className="flex items-center gap-2">
          <MessageCircle size={17} className="text-violet-300" />
          <span className="font-bold">گفتگو</span>
        </div>

        <span
          className={
            "flex items-center gap-1 text-[11px] " +
            (connected ? "text-emerald-300" : "text-slate-500")
          }
        >
          {connected ? <Wifi size={13} /> : <WifiOff size={13} />}
          {connected ? "متصل" : "در حال اتصال"}
        </span>
      </div>

      {error && (
        <p className="m-3 rounded-xl bg-amber-400/10 p-2 text-xs leading-5 text-amber-200">
          {error}
        </p>
      )}

      <div className="scrollbar flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="mt-12 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-violet-400/10 text-violet-200">
              <MessageCircle size={20} />
            </div>

            <p className="mt-4 text-sm font-bold">
              گفتگو رو شروع کن
            </p>

            <p className="mt-2 text-xs leading-6 text-slate-500">
              پیام‌های این گفتگو فقط در طول جلسه در دسترس هستند.
            </p>
          </div>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className="rounded-2xl bg-white/[.045] p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-violet-200">
                {m.senderName || "عضو جلسه"}
              </span>

              <span className="text-[10px] text-slate-500">
                {new Date(m.sentAt).toLocaleTimeString("fa-IR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>

            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-200">
              {m.message}
            </p>
          </div>
        ))}

        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="border-t border-white/5 p-3">
        <div className="flex items-center gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={2000}
            placeholder="پیامت رو بنویس…"
            disabled={!connected}
            className="input !rounded-xl !py-3 text-sm"
          />

          <button
            type="submit"
            disabled={!text.trim() || !connected}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-violet-500 text-white disabled:opacity-40"
          >
            <Send size={17} />
          </button>
        </div>
      </form>
    </aside>
  );
}
