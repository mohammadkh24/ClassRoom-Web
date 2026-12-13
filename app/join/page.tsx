"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Video, UserRound, KeyRound, ArrowLeft } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { Brand } from "@/components/ui";
export default function JoinPage() {
  const router = useRouter();
  const [meetingId, setMeetingId] = useState(""),
    [guestName, setGuestName] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await api.post(
        `/meetings/${meetingId.trim()}/participants/join/guest`,
        { guestName }
      );
      sessionStorage.setItem(`classroom_guest_${meetingId}`, result.guestToken);
      router.push(`/meetings/${meetingId}?guest=1`);
    } catch (err) {
      const msg = errorMessage(err);
      if (/تأیید|approval|درخواست/.test(msg)) {
        try {
          await api.post(`/meetings/${meetingId.trim()}/join-requests/guest`, {
            guestName,
          });
          setError(
            "درخواست ورودت برای میزبان ارسال شد. بعد از تأیید، برای دریافت دسترسی باید توکن مهمان به تو تحویل داده شود."
          );
        } catch (e) {
          setError(errorMessage(e));
        }
      } else setError(msg);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden p-5">
      <div className="orb absolute -right-20 top-0 h-96 w-96 bg-violet-600" />
      <div className="orb absolute bottom-0 left-0 h-96 w-96 bg-blue-600" />
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass relative w-full max-w-lg rounded-[30px] p-7 md:p-10"
      >
        <Brand />
        <div className="mt-10">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-violet-400/10 text-violet-200">
            <Video size={25} />
          </span>
          <p className="mt-6 text-sm font-bold text-violet-300">
            به جمع گفتگو بپیوند
          </p>
          <h1 className="mt-2 text-3xl font-black">ورود به جلسه</h1>
          <p className="mt-3 text-sm leading-7 text-slate-400">
            شناسه جلسه و نام نمایشی خودت رو وارد کن.
          </p>
        </div>
        <form onSubmit={submit} className="mt-8 space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm text-slate-300">
              شناسه جلسه
            </span>
            <div className="relative">
              <KeyRound
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500"
                size={17}
              />
              <input
                className="input pr-12"
                required
                value={meetingId}
                onChange={(e) => setMeetingId(e.target.value)}
                placeholder="شناسه UUID جلسه"
                dir="ltr"
              />
            </div>
          </label>
          <label className="block">
            <span className="mb-2 block text-sm text-slate-300">
              نام نمایشی
            </span>
            <div className="relative">
              <UserRound
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500"
                size={17}
              />
              <input
                className="input pr-12"
                required
                minLength={2}
                maxLength={100}
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="نام شما"
              />
            </div>
          </label>
          {error && (
            <p className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-sm leading-7 text-amber-200">
              {error}
            </p>
          )}
          <button disabled={busy} className="btn-primary w-full">
            {busy ? (
              "در حال اتصال…"
            ) : (
              <>
                ورود به جلسه <ArrowLeft size={17} />
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
