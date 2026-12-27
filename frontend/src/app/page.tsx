"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import {
  Clock,
  Compass,
  Globe,
  Loader2,
  MapPin,
  Mic,
  Plus,
  Send,
  Square,
  TrainFront,
  User,
  Volume2,
  Zap,
} from "lucide-react";
import StopTimeline from "@/components/StopTimeline";
import type { LiveBadgeInfo, RouteStop } from "@/components/RouteMap";

const RouteMap = dynamic(() => import("@/components/RouteMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-xl border border-zinc-800 bg-[#060a0d] text-xs text-zinc-500">
      Loading RailRadar map...
    </div>
  ),
});

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const STORAGE_KEY = "railvaani_chat_v1";
const MAX_RECORD_SECONDS = 25;

const LANGUAGES = [
  { code: "hi-IN", label: "हिन्दी" },
  { code: "en-IN", label: "English" },
  { code: "bn-IN", label: "বাংলা" },
  { code: "ta-IN", label: "தமிழ்" },
  { code: "te-IN", label: "తెలుగు" },
  { code: "mr-IN", label: "मराठी" },
  { code: "gu-IN", label: "ગુજરાતી" },
  { code: "kn-IN", label: "ಕನ್ನಡ" },
  { code: "ml-IN", label: "മലയാളം" },
  { code: "pa-IN", label: "ਪੰਜਾਬੀ" },
  { code: "od-IN", label: "ଓଡ଼ିଆ" },
];

const SAMPLE_PROMPTS = [
  {
    title: "12964 Live Status",
    subtitle: "Real-time location & delay",
    prompt: "12964 मेवाड़ एक्सप्रेस अभी कहाँ है और कितनी लेट है?",
    lang: "hi-IN",
  },
  {
    title: "Udaipur → Delhi",
    subtitle: "Night trains from UDZ",
    prompt: "Udaipur se Delhi jaane ke liye raat ki kaunsi train hai?",
    lang: "hi-IN",
  },
  {
    title: "Explore Hidden Gems",
    subtitle: "Best offbeat rail trips in Dec",
    prompt: "December mein ghoomne ke liye hidden gems kaunse hain?",
    lang: "hi-IN",
  },
  {
    title: "Chennai → Bengaluru",
    subtitle: "தமிழ் query demo",
    prompt: "சென்னையிலிருந்து பெங்களூரு செல்லும் ரயில்கள் எவை?",
    lang: "ta-IN",
  },
];

interface TrainItem {
  train_number: string;
  train_name: string;
  type: string;
  from_code: string;
  to_code: string;
  departure: string;
  arrival: string;
  dep_day: number;
  arr_day: number;
  running_days: string;
}

interface ExploreItem {
  name: string;
  state: string;
  station_code: string;
  tier?: string;
  experience?: string;
  ideal_days?: number;
  direct_trains?: number;
  direct_train_count?: number;
  sample_train?: string;
}

interface LatencyInfo {
  asr_ms?: number;
  llm_ms?: number;
  tts_ms?: number;
  total_ms?: number;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  lang?: string;
  trains?: TrainItem[];
  explore?: ExploreItem[];
  audioBase64?: string;
  latency?: LatencyInfo;
}

function getTypeStyle(type?: string) {
  const t = (type || "").toLowerCase();
  if (t.includes("raj")) return "bg-amber-500/15 text-amber-300 ring-amber-500/30";
  if (t.includes("drnt") || t.includes("duronto"))
    return "bg-orange-500/15 text-orange-300 ring-orange-500/30";
  if (t.includes("gr") || t.includes("garib"))
    return "bg-sky-500/15 text-sky-300 ring-sky-500/30";
  return "bg-zinc-800 text-zinc-300 ring-zinc-700";
}

function formatErrorDetail(detail: unknown, fallback: string): string {
  if (typeof detail === "string" && detail.trim()) return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0];
    if (typeof first === "object" && first !== null && "msg" in first) {
      return String((first as { msg: unknown }).msg);
    }
  }
  return fallback;
}

export default function RailVaaniPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [language, setLanguage] = useState("hi-IN");
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [selectedTrain, setSelectedTrain] = useState<string>("");
  const [routeLabel, setRouteLabel] = useState<string>("");
  const [routeStops, setRouteStops] = useState<RouteStop[]>([]);
  const [liveInfo, setLiveInfo] = useState<LiveBadgeInfo | null>(null);
  const [loadingRoute, setLoadingRoute] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const autoStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (Array.isArray(saved.messages)) setMessages(saved.messages);
        if (typeof saved.language === "string") setLanguage(saved.language);
        if (typeof saved.selectedTrain === "string" && saved.selectedTrain) {
          loadTrainRoute(saved.selectedTrain);
        }
      }
    } catch {
      // ignore corrupted storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const slimMessages = messages.map(({ audioBase64: _skip, ...rest }) => rest);
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ messages: slimMessages, language, selectedTrain })
      );
    } catch {
      // ignore quota errors
    }
  }, [messages, language, selectedTrain, hydrated]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    return () => {
      clearRecordingTimers();
    };
  }, []);

  function clearRecordingTimers() {
    if (autoStopTimerRef.current) {
      clearTimeout(autoStopTimerRef.current);
      autoStopTimerRef.current = null;
    }
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    setRecordSeconds(0);
  }

  function buildHistory() {
    return messages.slice(-8).map((m) => ({ role: m.role, content: m.text }));
  }

  async function loadTrainRoute(trainNumber: string, fallbackName?: string) {
    setSelectedTrain(trainNumber);
    setLoadingRoute(true);
    try {
      const res = await fetch(`${API_URL}/api/train/${trainNumber}/route`);
      if (!res.ok) throw new Error("Route not found");
      const data = await res.json();
      setRouteStops(data.stops || []);
      const t = data.train;
      setRouteLabel(
        t ? `${t.train_number} · ${t.train_name}` : `${trainNumber} ${fallbackName || ""}`
      );
    } catch {
      setError(`Could not load route map for train ${trainNumber}.`);
    } finally {
      setLoadingRoute(false);
    }
  }

  function playAudio(b64?: string) {
    if (!b64) return;
    if (audioRef.current) audioRef.current.pause();
    const audio = new Audio(`data:audio/wav;base64,${b64}`);
    audioRef.current = audio;
    audio.play().catch(() => {});
  }

  function syncMapFromResponse(
    data: { trains?: TrainItem[]; live_status?: LiveBadgeInfo | null },
    queryText: string
  ) {
    if (data.live_status) {
      setLiveInfo(data.live_status);
      if (data.live_status.trainNumber) loadTrainRoute(data.live_status.trainNumber);
      return;
    }

    const trains = data.trains || [];
    if (trains.length > 0) {
      setLiveInfo(null);
      loadTrainRoute(trains[0].train_number, trains[0].train_name);
      return;
    }

    const match = queryText.match(/\b(\d{5})\b/);
    if (match) {
      setLiveInfo(null);
      loadTrainRoute(match[1]);
    }
  }

  async function sendText(promptText?: string, langOverride?: string) {
    const text = (promptText ?? input).trim();
    if (!text || loading) return;
    const chosenLang = langOverride || language;
    const historyPayload = buildHistory();

    setError(null);
    setInput("");
    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: "user", text, lang: chosenLang },
    ]);
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/chat-turn`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          text,
          language_code: chosenLang,
          history: historyPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(formatErrorDetail(data.detail, "Backend error"));

      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: data.reply_text,
          lang: data.detected_language || data.language_code,
          trains: data.trains || [],
          explore: data.explore_results || [],
          audioBase64: data.audio_base64,
          latency: data.latency || data.timings,
        },
      ]);

      syncMapFromResponse(data, text);
      playAudio(data.audio_base64);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to reach backend API.");
    } finally {
      setLoading(false);
    }
  }

  async function toggleRecording() {
    if (recording) {
      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }
      return;
    }

    try {
      setError(null);
      const historyPayload = buildHistory();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        setRecording(false);
        clearRecordingTimers();
        stream.getTracks().forEach((t) => t.stop());

        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const formData = new FormData();
        formData.append("file", blob, "voice.webm");
        formData.append("history", JSON.stringify(historyPayload));

        setLoading(true);
        try {
          const res = await fetch(`${API_URL}/api/voice-turn`, {
            method: "POST",
            body: formData,
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(formatErrorDetail(data.detail, "Voice processing failed"));
          }

          const userSaid = data.user_transcript || data.user_text || data.transcript || "";

          setMessages((prev) => [
            ...prev,
            {
              id: crypto.randomUUID(),
              role: "user",
              text: userSaid,
              lang: data.detected_language || data.language_code,
            },
            {
              id: crypto.randomUUID(),
              role: "assistant",
              text: data.reply_text,
              lang: data.detected_language || data.language_code,
              trains: data.trains || [],
              explore: data.explore_results || [],
              audioBase64: data.audio_base64,
              latency: data.latency || data.timings,
            },
          ]);

          syncMapFromResponse(data, userSaid);
          playAudio(data.audio_base64);
        } catch (e) {
          setError(e instanceof Error ? e.message : "Voice turn failed.");
        } finally {
          setLoading(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);

      countdownIntervalRef.current = setInterval(() => {
        setRecordSeconds((s) => Math.min(s + 1, MAX_RECORD_SECONDS));
      }, 1000);

      autoStopTimerRef.current = setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, MAX_RECORD_SECONDS * 1000);
    } catch {
      clearRecordingTimers();
      setError("Microphone access denied or unavailable.");
    }
  }

  function resetChat() {
    setMessages([]);
    setRouteStops([]);
    setRouteLabel("");
    setSelectedTrain("");
    setLiveInfo(null);
    setError(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#060a0d] text-zinc-100">
      {/* Left Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-emerald-500/10 bg-gradient-to-b from-[#081316] via-[#060a0d] to-[#060a0d] p-3.5 md:flex">
        <div className="mb-5 flex items-center gap-2.5 px-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.2)]">
            <TrainFront className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-white">RailVaani</div>
            <div className="text-[10px] text-emerald-400/80">Your Railway Companion</div>
          </div>
        </div>

        <button
          onClick={resetChat}
          className="mb-6 flex items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
        >
          <Plus className="h-3.5 w-3.5" /> New Journey Chat
        </button>

        <div className="mb-2.5 flex items-center gap-1.5 px-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
          <Globe className="h-3 w-3 text-emerald-400" /> Indian Languages ({LANGUAGES.length})
        </div>
        <div className="grid grid-cols-3 gap-1.5 overflow-y-auto">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              onClick={() => setLanguage(l.code)}
              className={`rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${
                language === l.code
                  ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/50 shadow-[0_0_12px_rgba(16,185,129,0.18)]"
                  : "bg-zinc-900/80 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        <div className="mt-auto mb-3 rounded-xl border border-amber-500/20 bg-gradient-to-br from-emerald-500/10 via-zinc-900/60 to-amber-500/5 p-3 text-[10px] leading-relaxed text-zinc-400">
          <div className="mb-1 flex items-center gap-1 font-semibold text-amber-300">
            <Zap className="h-3 w-3" /> Hybrid Schedule + Live
          </div>
          <div>8,990 stations · 5,208 trains</div>
          <div className="mt-0.5 flex items-center gap-1 text-emerald-400">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            Real-time RailRadar GPS
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl border border-zinc-800/80 bg-zinc-900/50 px-2.5 py-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-300 ring-1 ring-emerald-500/40">
            P
          </div>
          <div className="min-w-0">
            <div className="truncate text-xs font-medium text-zinc-200">Prince Rao</div>
            <div className="truncate text-[10px] text-zinc-500">Sarvam Hackathon</div>
          </div>
        </div>
      </aside>

      {/* Center: Voice Chat */}
      <main className="flex min-w-0 flex-1 flex-col border-r border-emerald-500/10 bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.06),_transparent_55%)]">
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-zinc-800/70 px-4">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            <span>Saaras v4 · Sarvam 105B · Bulbul v4 · RailRadar</span>
          </div>
          <span className="rounded-lg border border-zinc-800 bg-zinc-900/80 px-2.5 py-1 font-mono text-[10px] text-emerald-300">
            {LANGUAGES.find((l) => l.code === language)?.label || language}
          </span>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-5">
          {messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-xl flex-col items-center justify-center text-center">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30 shadow-[0_0_24px_rgba(16,185,129,0.25)]">
                <TrainFront className="h-6 w-6" />
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-white">
                Where are you traveling today?
              </h1>
              <p className="mt-2 max-w-md text-sm text-zinc-400">
                Ask by voice or text in any Indian language. RailVaani checks real schedules, live delays, and plots routes on RailRadar.
              </p>

              <div className="mt-6 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
                {SAMPLE_PROMPTS.map((s) => (
                  <button
                    key={s.title}
                    onClick={() => sendText(s.prompt, s.lang)}
                    className="rounded-xl border border-zinc-800/90 bg-zinc-900/60 p-3.5 text-left transition hover:border-emerald-500/50 hover:bg-emerald-500/5"
                  >
                    <div className="text-xs font-semibold text-zinc-100">{s.title}</div>
                    <div className="mt-0.5 text-[11px] text-zinc-500">{s.subtitle}</div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-2xl space-y-5">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
                >
                  {m.role === "user" ? (
                    <div className="flex items-center gap-2.5">
                      <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white shadow-[0_0_16px_rgba(16,185,129,0.2)]">
                        {m.text}
                      </div>
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-zinc-300 ring-1 ring-zinc-700">
                        <User className="h-4 w-4" />
                      </div>
                    </div>
                  ) : (
                    <div className="flex w-full items-start gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.25)]">
                        <TrainFront className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="max-w-[95%] rounded-2xl rounded-tl-sm border border-zinc-800/90 bg-zinc-900/90 px-4 py-3 text-sm leading-relaxed text-zinc-100">
                          {m.text}
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {m.audioBase64 && (
                            <button
                              onClick={() => playAudio(m.audioBase64)}
                              className="flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300 transition hover:bg-emerald-500/20"
                            >
                              <Volume2 className="h-3 w-3" /> Play voice
                            </button>
                          )}
                          {m.latency && (
                            <span className="flex items-center gap-1 rounded-md bg-zinc-900/80 px-2 py-1 font-mono text-[10px] text-zinc-400 ring-1 ring-zinc-800">
                              <Clock className="h-3 w-3 text-zinc-500" />
                              {m.latency.asr_ms ? `ASR ${m.latency.asr_ms}ms · ` : ""}
                              LLM {m.latency.llm_ms}ms · TTS {m.latency.tts_ms}ms · Total{" "}
                              {m.latency.total_ms}ms
                            </span>
                          )}
                        </div>

                        {m.trains && m.trains.length > 0 && (
                          <div className="mt-3 grid w-full max-w-[98%] grid-cols-1 gap-2.5 sm:grid-cols-2">
                            {m.trains.map((t, idx) => {
                              const isSelected = selectedTrain === t.train_number;
                              return (
                                <button
                                  key={t.train_number}
                                  onClick={() => {
                                    setLiveInfo(null);
                                    loadTrainRoute(t.train_number, t.train_name);
                                  }}
                                  className={`group rounded-xl border p-3 text-left transition ${
                                    isSelected
                                      ? "border-emerald-400/80 bg-emerald-500/10 shadow-[0_0_18px_rgba(16,185,129,0.18)]"
                                      : "border-zinc-800/90 bg-zinc-900/70 hover:border-emerald-500/40"
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono text-xs font-bold text-emerald-400">
                                      {t.train_number}
                                    </span>
                                    <span
                                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ring-1 ${getTypeStyle(
                                        t.type
                                      )}`}
                                    >
                                      {t.type}
                                    </span>
                                  </div>
                                  <div className="mt-1 truncate text-xs font-medium text-zinc-100">
                                    {t.train_name}
                                  </div>
                                  <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-zinc-400">
                                    <span>
                                      {t.from_code} {t.departure?.slice(0, 5)}
                                    </span>
                                    <span className="text-zinc-600">→</span>
                                    <span>
                                      {t.to_code} {t.arrival?.slice(0, 5)}
                                    </span>
                                  </div>
                                  {idx === 0 && (
                                    <div className="mt-2 inline-flex items-center rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                                      ★ Best Choice
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {m.explore && m.explore.length > 0 && (
                          <div className="mt-3 grid w-full max-w-[98%] grid-cols-1 gap-2.5 sm:grid-cols-2">
                            {m.explore.map((d) => {
                              const count = d.direct_trains ?? d.direct_train_count;
                              return (
                                <button
                                  key={`${d.station_code}-${d.name}`}
                                  onClick={() =>
                                    sendText(`Trains to ${d.name} (${d.station_code})`, language)
                                  }
                                  className="rounded-xl border border-zinc-800/90 bg-zinc-900/70 p-3 text-left transition hover:border-emerald-500/50 hover:bg-emerald-500/5"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-100">
                                      <Compass className="h-3.5 w-3.5 text-emerald-400" />
                                      {d.name}
                                    </span>
                                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                                      {d.station_code}
                                    </span>
                                  </div>
                                  <div className="mt-1 text-[10px] text-zinc-500">
                                    {d.state}
                                    {d.ideal_days ? ` · ${d.ideal_days} days` : ""}
                                    {typeof count === "number" ? ` · ${count} direct trains` : ""}
                                  </div>
                                  {d.experience && (
                                    <div className="mt-1.5 line-clamp-2 text-[11px] text-zinc-300">
                                      {d.experience}
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2.5 pl-10 text-xs text-zinc-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
                  Thinking with Sarvam 105B & checking live rail data...
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {error && (
          <div className="mx-4 mb-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs text-red-300">
            {error}
          </div>
        )}

        {/* Input Bar */}
        <div className="shrink-0 border-t border-zinc-800/70 p-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendText();
            }}
            className="mx-auto flex max-w-2xl items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/90 px-3 py-2 focus-within:border-emerald-500/50 focus-within:shadow-[0_0_20px_rgba(16,185,129,0.12)]"
          >
            <button
              type="button"
              onClick={toggleRecording}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                recording
                  ? "animate-pulse bg-red-500 text-white"
                  : "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
              }`}
              title={recording ? "Stop recording" : `Speak (max ${MAX_RECORD_SECONDS}s)`}
            >
              {recording ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-4 w-4" />}
            </button>

            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                recording
                  ? `Listening... ${recordSeconds}s / ${MAX_RECORD_SECONDS}s (auto-stops)`
                  : "Ask live status, routes, or fares in any language..."
              }
              className="flex-1 bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
            />

            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </main>

      {/* Right: RailRadar Map + Ordered Stop Timeline */}
      <section className="hidden w-[420px] shrink-0 flex-col bg-[#060a0d] p-3 lg:flex xl:w-[480px]">
        <div className="mb-2 flex items-center justify-between rounded-xl border border-zinc-800/80 bg-zinc-900/50 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-zinc-100">RailRadar Route View</div>
              {routeLabel && (
                <div className="truncate font-mono text-[10px] text-emerald-400">
                  {routeLabel}
                </div>
              )}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {loadingRoute ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400 ring-1 ring-emerald-500/30">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                {liveInfo?.isLive ? "Live" : "Ready"}
              </span>
            )}
          </div>
        </div>

        <div className="h-[52%] min-h-[260px]">
          <RouteMap stops={routeStops} trainLabel={routeLabel} liveInfo={liveInfo} />
        </div>

        <div className="mt-3 flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-zinc-800/80 bg-[#080d11]">
          <div className="border-b border-zinc-800/80 px-3.5 py-2 text-[11px] font-medium text-zinc-400">
            Ordered Stop Timeline {routeStops.length > 0 ? `(${routeStops.length} halts)` : ""}
          </div>
          <div className="min-h-0 flex-1">
            <StopTimeline
              stops={routeStops}
              activeStationCode={liveInfo?.currentStationCode}
            />
          </div>
        </div>
      </section>
    </div>
  );
}