"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  CalendarDays,
  Clock3,
  Plus,
  Video,
  Users,
  Sparkles,
  LogOut,
  ArrowUpLeft,
} from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/components/providers";
import {
  Button,
  Empty,
  PageIntro,
  Shell,
  Stat,
  CopyButton,
} from "@/components/ui";
import { faDate, faNumber } from "@/lib/format";
type Meeting = {
  id: string;
  title: string;
  description?: string;
  status: "SCHEDULED" | "LIVE" | "ENDED" | "CANCELLED";
  scheduledAt?: string | null;
  joinCode?: string;
  createdAt: string;
};
export default function Dashboard() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);
  useEffect(() => {
    if (user)
      api
        .get("/meetings", { params: { page: 1, limit: 8 } })
        .then((r) => setMeetings(r.items || []))
        .catch((e) => setError(errorMessage(e)))
        .finally(() => setBusy(false));
  }, [user]);
  const live = meetings.filter((m) => m.status === "LIVE").length;
  const upcoming = meetings.filter((m) => m.status === "SCHEDULED").length;
  return (
    <Shell active="dashboard">
      <div className="mb-8 flex justify-end">
        <button
          onClick={logout}
          className="btn-secondary flex items-center gap-2 text-xs"
        >
          <LogOut size={15} /> خروج از حساب
        </button>
      </div>
      <PageIntro
        eyebrow="فضای کاری شخصی شما"
        title={`سلام ${user?.name?.split(" ")[0] || "دوست من"}، خوش اومدی`}
        description="همه‌چیز برای یک گفتگوی خوب آماده‌ست. جلسه‌ات رو شروع کن یا برنامه‌ریزی کن."
        action={
          <Button href="/meetings/new">
            <Plus size={17} /> جلسه جدید
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Stat
          label="کل جلسه‌ها"
          value={faNumber(meetings.length)}
          icon={<Video size={19} />}
          accent="bg-violet-400/10 text-violet-200"
        />
        <Stat
          label="جلسه‌های در حال برگزاری"
          value={faNumber(live)}
          icon={<Users size={19} />}
          accent="bg-emerald-400/10 text-emerald-200"
        />
        <Stat
          label="جلسه‌های برنامه‌ریزی‌شده"
          value={faNumber(upcoming)}
          icon={<CalendarDays size={19} />}
          accent="bg-blue-400/10 text-blue-200"
        />
      </div>
      <div className="mt-10 flex items-center justify-between">
        <div>
          <p className="text-xs font-bold text-violet-300">مدیریت جلسات</p>
          <h2 className="mt-2 text-2xl font-black">جلسه‌های اخیر</h2>
        </div>
        <Button variant="secondary" href="/dashboard#meetings">
          مشاهده همه <ArrowUpLeft size={15} />
        </Button>
      </div>
      <div id="meetings" className="mt-5">
        {busy ? (
          <div className="card p-12 text-center text-slate-400">
            در حال دریافت جلسه‌ها…
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-5 text-sm text-red-300">
            {error}
          </div>
        ) : meetings.length === 0 ? (
          <Empty
            title="هنوز جلسه‌ای نساختی"
            desc="اولین جلسه‌ات رو بساز و لینک دعوت رو با بقیه به اشتراک بذار."
            action={
              <Button href="/meetings/new">
                <Plus size={16} /> ساخت اولین جلسه
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {meetings.map((m, i) => (
              <motion.article
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                key={m.id}
                className="card p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span
                      className={
                        "rounded-full px-3 py-1 text-[11px] " +
                        (m.status === "LIVE"
                          ? "bg-emerald-400/10 text-emerald-300"
                          : m.status === "SCHEDULED"
                          ? "bg-blue-400/10 text-blue-300"
                          : "bg-white/5 text-slate-400")
                      }
                    >
                      {m.status === "LIVE"
                        ? "در حال برگزاری"
                        : m.status === "SCHEDULED"
                        ? "برنامه‌ریزی‌شده"
                        : m.status === "ENDED"
                        ? "پایان‌یافته"
                        : "لغوشده"}
                    </span>
                    <h3 className="mt-4 text-lg font-bold">{m.title}</h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-400">
                      {m.description || "بدون توضیحات"}
                    </p>
                  </div>
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-violet-400/10 text-violet-200">
                    <Video size={20} />
                  </div>
                </div>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-4">
                  <span className="flex items-center gap-2 text-xs text-slate-400">
                    <Clock3 size={14} />
                    {faDate(m.scheduledAt || m.createdAt)}
                  </span>
                  <div className="flex gap-2">
                    <CopyButton value={m.id} label="شناسه جلسه" />
                    <Button
                      href={`/meetings/${m.id}`}
                      variant="secondary"
                      className="!px-3 !py-2 text-xs"
                    >
                      مدیریت <ArrowUpLeft size={14} />
                    </Button>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>
      <div className="mt-8 rounded-3xl border border-violet-300/10 bg-gradient-to-l from-violet-500/10 via-blue-500/5 to-transparent p-6 md:p-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-start gap-4">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-violet-400/10 text-violet-200">
              <Sparkles size={22} />
            </span>
            <div>
              <h3 className="font-bold">جلسه مهمی در پیش داری؟</h3>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                در چند ثانیه اتاق خودت رو بساز و تیم رو دعوت کن.
              </p>
            </div>
          </div>
          <Button href="/meetings/new">
            برنامه‌ریزی جلسه <ArrowUpLeft size={16} />
          </Button>
        </div>
      </div>
    </Shell>
  );
}
