"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  ParticipantTile,
  useTracks,
  useLocalParticipant,
  useParticipants,
  useRoomContext,
} from "@livekit/components-react";
import { Track } from "livekit-client";
import "@livekit/components-styles";
import {
  ArrowRight,
  Copy,
  DoorOpen,
  LoaderCircle,
  ShieldCheck,
  Users,
  Video,
} from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/components/providers";
import { Button, CopyButton } from "@/components/ui";
import ChatPanel from "@/components/chat-panel";
type Meeting = {
  id: string;
  title: string;
  description?: string;
  status: string;
  roomName: string;
  joinCode: string;
  scheduledAt?: string | null;
  guestAccess: boolean;
  approvalRequired: boolean;
};
type Participant = {
  id: string;
  guestName?: string;
  role: string;
  status: string;
  user?: { name: string };
};
export default function MeetingPage() {
  const params = useParams<{ id: string }>();
  const meetingId = params.id;
  const router = useRouter();
  const { user, loading } = useAuth();
  const [meeting, setMeeting] = useState<Meeting | null>(null),
    [participants, setParticipants] = useState<Participant[]>([]),
    [pending, setPending] = useState<any[]>([]),
    [room, setRoom] = useState<{ serverUrl: string; token: string } | null>(
      null
    ),
    [socketToken, setSocketToken] = useState(""),
    [guest, setGuest] = useState(false),
    [guestName, setGuestName] = useState("مهمان"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [handoff, setHandoff] = useState("");
  const load = useCallback(async () => {
    try {
      const isGuest =
        new URLSearchParams(window.location.search).get("guest") === "1";
      setGuest(isGuest);
      let m;
      if (isGuest) {
        const token = sessionStorage.getItem(`classroom_guest_${meetingId}`);
        if (!token)
          throw new Error(
            "نشست مهمان پیدا نشد؛ دوباره از صفحه ورود مهمان وارد شو."
          );
        const response = await api.get(`/meetings/${meetingId}/guest`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        m = response.meeting;
        setGuestName(response.participant?.guestName || "مهمان");
        setSocketToken(token);
        const people = await api.get(
          `/meetings/${meetingId}/participants/guest`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setParticipants(Array.isArray(people) ? people : []);
      } else {
        m = await api.get(`/meetings/${meetingId}`);
        const people = await api.get(`/meetings/${meetingId}/participants`);
        setParticipants(Array.isArray(people) ? people : []);
        const requests = await api.get(
          `/meetings/${meetingId}/join-requests/pending`
        );
        setPending(Array.isArray(requests) ? requests : []);
      }
      setMeeting(m);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [meetingId]);
  useEffect(() => {
    if (!loading) {
      const isGuest =
        new URLSearchParams(window.location.search).get("guest") === "1";
      if (!user && !isGuest) {
        router.replace("/login");
        return;
      }
      void load();
    }
  }, [loading, user, load, router]);
  async function enter() {
    setBusy(true);
    setError("");
    try {
      let token = "";
      if (guest) {
        token = sessionStorage.getItem(`classroom_guest_${meetingId}`) || "";
        const data = await api.post(
          `/meetings/${meetingId}/livekit/guest-token`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setRoom(data);
        setSocketToken(token);
      } else {
        if (meeting?.status === "SCHEDULED")
          await api.patch(`/meetings/${meetingId}/start`);
        const data = await api.post(`/meetings/${meetingId}/livekit/token`);
        setRoom(data);
        token = localStorage.getItem("classroom_token") || "";
        setSocketToken(token);
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function leave() {
    try {
      if (guest) {
        const token =
          sessionStorage.getItem(`classroom_guest_${meetingId}`) || "";
        await api.post(
          `/meetings/${meetingId}/participants/leave/guest`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        sessionStorage.removeItem(`classroom_guest_${meetingId}`);
      } else {
        await api.patch(`/meetings/${meetingId}/end`);
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setRoom(null);
      router.push("/dashboard");
    }
  }
  async function reviewRequest(
    requestId: string,
    action: "approve" | "reject"
  ) {
    try {
      const data = await api.patch(
        `/meetings/${meetingId}/join-requests/${requestId}/${action}`
      );
      if (action === "approve" && data?.guestSession?.guestToken) {
        setHandoff(data.guestSession.guestToken);
      }
      await load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }
  if (room) {
    return (
      <div className="fixed inset-0 flex flex-col bg-[#070a12]">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-4 md:px-6">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-500/20 text-violet-200">
              <Video size={18} />
            </span>
            <div>
              <p className="text-sm font-bold">
                {meeting?.title || "جلسه کلاس‌روم"}
              </p>
              <p className="text-[10px] text-emerald-300">
                جلسه در حال برگزاری
              </p>
            </div>
          </div>
          <Button
            onClick={leave}
            className="!bg-red-500/90 !px-3 !py-2 text-xs"
          >
            <DoorOpen size={15} /> پایان و خروج
          </Button>
        </header>
        <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[1fr_330px]">
          <div className="lk-root min-h-[450px]">
            <LiveKitRoom
              serverUrl={room.serverUrl}
              token={room.token}
              connect
              audio
              video
              onDisconnected={() => setRoom(null)}
            >
              <RoomStage onLeave={leave} />
              <RoomAudioRenderer />
            </LiveKitRoom>
          </div>
          <ChatPanel meetingId={meetingId} token={socketToken} />
        </div>
      </div>
    );
  }
  return (
    <main className="relative min-h-screen overflow-hidden p-5 md:p-10">
      <div className="orb absolute -right-20 top-0 h-96 w-96 bg-violet-600" />
      <div className="orb absolute bottom-0 left-0 h-96 w-96 bg-blue-600" />
      <div className="relative mx-auto max-w-5xl">
        <div className="mb-8 flex items-center justify-between">
          <Button href="/dashboard" variant="secondary">
            <ArrowRight size={16} /> بازگشت
          </Button>
          <span className="text-sm font-black">
            کلاس‌روم<span className="text-violet-300">.</span>
          </span>
        </div>
        {error && (
          <div className="mb-5 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}
        {!meeting ? (
          <div className="glass rounded-3xl p-12 text-center text-slate-400">
            در حال دریافت اطلاعات جلسه…
          </div>
        ) : (
          <>
            <section className="glass rounded-[30px] p-7 md:p-10">
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
                <div>
                  <span
                    className={
                      "rounded-full px-3 py-1 text-xs " +
                      (meeting.status === "LIVE"
                        ? "bg-emerald-400/10 text-emerald-300"
                        : "bg-blue-400/10 text-blue-300")
                    }
                  >
                    {meeting.status === "LIVE"
                      ? "در حال برگزاری"
                      : meeting.status === "SCHEDULED"
                      ? "آماده شروع"
                      : "پایان‌یافته"}
                  </span>
                  <h1 className="mt-5 text-3xl font-black md:text-4xl">
                    {meeting.title}
                  </h1>
                  <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400">
                    {meeting.description ||
                      "اتاق جلسه شما آماده است. افراد را دعوت کنید و گفتگو را شروع کنید."}
                  </p>
                </div>
                <span className="grid h-16 w-16 shrink-0 place-items-center rounded-3xl bg-gradient-to-br from-violet-500/20 to-blue-500/20 text-violet-200">
                  <Video size={28} />
                </span>
              </div>
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/5 bg-white/[.03] p-4">
                  <p className="text-xs text-slate-500">شناسه جلسه</p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <code className="truncate text-xs text-slate-200" dir="ltr">
                      {meeting.id}
                    </code>
                    <CopyButton value={meeting.id} />
                  </div>
                </div>
                <div className="rounded-2xl border border-white/5 bg-white/[.03] p-4">
                  <p className="text-xs text-slate-500">کد دعوت</p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <code
                      className="text-lg font-bold tracking-widest text-violet-200"
                      dir="ltr"
                    >
                      {meeting.joinCode || "—"}
                    </code>
                    {meeting.joinCode && (
                      <CopyButton value={meeting.joinCode} />
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                {meeting.status !== "ENDED" && (
                  <Button onClick={enter} disabled={busy}>
                    {busy ? (
                      <LoaderCircle className="animate-spin" size={17} />
                    ) : (
                      <Video size={17} />
                    )}{" "}
                    {meeting.status === "SCHEDULED"
                      ? "شروع جلسه و ورود"
                      : "ورود به جلسه"}
                  </Button>
                )}
                {guest && (
                  <Button onClick={leave} variant="secondary">
                    خروج از جلسه
                  </Button>
                )}
              </div>
            </section>
            <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
              <section className="card p-6">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 font-bold">
                    <Users size={18} className="text-violet-300" /> شرکت‌کنندگان
                  </h2>
                  <span className="text-xs text-slate-400">
                    {participants.length.toLocaleString("fa-IR")} نفر
                  </span>
                </div>
                {participants.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500">
                    هنوز کسی وارد جلسه نشده.
                  </p>
                ) : (
                  <div className="mt-5 space-y-3">
                    {participants.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-xl bg-white/[.03] p-3"
                      >
                        <span className="text-sm">
                          {p.guestName || p.user?.name || "شرکت‌کننده"}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {p.role === "HOST" ? "میزبان" : "شرکت‌کننده"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
              <section className="card p-6">
                <h2 className="flex items-center gap-2 font-bold">
                  <ShieldCheck size={18} className="text-violet-300" />{" "}
                  درخواست‌های ورود
                </h2>
                {pending.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500">
                    درخواست در انتظاری وجود ندارد.
                  </p>
                ) : (
                  <div className="mt-5 space-y-3">
                    {pending.map((r: any) => (
                      <div key={r.id} className="rounded-xl bg-white/[.03] p-3">
                        <p className="text-sm font-bold">
                          {r.guestName || r.user?.name || "کاربر"}
                        </p>
                        <div className="mt-3 flex gap-2">
                          <button
                            onClick={() => reviewRequest(r.id, "approve")}
                            className="rounded-lg bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200"
                          >
                            تأیید
                          </button>
                          <button
                            onClick={() => reviewRequest(r.id, "reject")}
                            className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-200"
                          >
                            رد درخواست
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {handoff && (
                  <div className="mt-4 rounded-xl border border-amber-300/20 bg-amber-300/5 p-3">
                    <p className="text-xs leading-6 text-amber-200">
                      توکن مهمان برای تحویل امن به کاربر تأییدشده:
                    </p>
                    <code
                      className="mt-2 block break-all text-[10px] text-slate-200"
                      dir="ltr"
                    >
                      {handoff}
                    </code>
                    <button
                      className="mt-2 text-xs text-violet-200"
                      onClick={() => navigator.clipboard.writeText(handoff)}
                    >
                      <Copy size={12} className="ml-1 inline" /> کپی توکن
                    </button>
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

function RoomStage({ onLeave }: { onLeave: () => void }) {
  const tracks = useTracks([Track.Source.Camera, Track.Source.ScreenShare], {
    onlySubscribed: false,
  });
  const participants = useParticipants();
  const {
    localParticipant,
    isMicrophoneEnabled,
    isCameraEnabled,
    isScreenShareEnabled,
  } = useLocalParticipant();
  const room = useRoomContext();
  return (
    <div className="flex h-full min-h-[450px] flex-col bg-[#080b14] p-3 md:p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-sm font-bold">فضای زنده جلسه</p>
          <p className="mt-1 text-xs text-slate-500">
            {participants.length.toLocaleString("fa-IR")} نفر حاضر
          </p>
        </div>
        <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300">
          ● زنده
        </span>
      </div>
      <div className="grid flex-1 auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {tracks.length
          ? tracks.map((track: any) => (
              <div
                key={track.publication?.trackSid || track.participant.identity}
                className="relative min-h-[180px] overflow-hidden rounded-2xl border border-white/10 bg-[#111827]"
              >
                <ParticipantTile trackRef={track} />
              </div>
            ))
          : participants.map((participant) => (
              <div
                key={participant.identity}
                className="flex min-h-[180px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-[#18213a] to-[#101625]"
              >
                <div className="grid h-16 w-16 place-items-center rounded-full bg-violet-400/15 text-2xl font-black text-violet-200">
                  {(participant.name || participant.identity || "؟").slice(
                    0,
                    1
                  )}
                </div>
                <p className="mt-4 text-sm font-bold">
                  {participant.name || participant.identity}
                </p>
                <p className="mt-1 text-xs text-slate-500">در جلسه</p>
              </div>
            ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-white/5 bg-[#111827] p-3">
        <button
          onClick={() =>
            localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled)
          }
          className={
            "rounded-xl px-4 py-3 text-xs " +
            (isMicrophoneEnabled
              ? "bg-white/10 text-white"
              : "bg-red-500/15 text-red-200")
          }
        >
          {isMicrophoneEnabled ? "میکروفون روشن" : "میکروفون خاموش"}
        </button>
        <button
          onClick={() => localParticipant.setCameraEnabled(!isCameraEnabled)}
          className={
            "rounded-xl px-4 py-3 text-xs " +
            (isCameraEnabled
              ? "bg-white/10 text-white"
              : "bg-red-500/15 text-red-200")
          }
        >
          {isCameraEnabled ? "دوربین روشن" : "دوربین خاموش"}
        </button>
        <button
          onClick={() =>
            localParticipant.setScreenShareEnabled(!isScreenShareEnabled)
          }
          className={
            "rounded-xl px-4 py-3 text-xs " +
            (isScreenShareEnabled
              ? "bg-violet-500/20 text-violet-200"
              : "bg-white/10 text-white")
          }
        >
          اشتراک صفحه
        </button>
        <button
          onClick={onLeave}
          className="rounded-xl bg-red-500 px-5 py-3 text-xs font-bold text-white"
        >
          پایان و خروج
        </button>
      </div>
    </div>
  );
}
