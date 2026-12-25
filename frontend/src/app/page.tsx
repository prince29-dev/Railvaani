"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import {
  Clock,
  Globe,
  Loader2,
  MapPin,
  Mic,
  Plus,
  Send,
  Square,
  TrainFront,
  Volume2,
} from "lucide-react";
import StopTimeline from "@/components/StopTimeline";
import type { RouteStop } from "@/components/RouteMap";

const RouteMap = dynamic(() => import("@/components/RouteMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-xs text-zinc-500">
      Loading RailRadar map...
    </div>
  ),
});

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const STORAGE_KEY = "railvaani_chat_v1";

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
    title: "Udaipur → Delhi",
    subtitle: "Night trains from UDZ",
    prompt: "Udaipur se Delhi jaane ke liye raat ki kaunsi train hai?",
    lang: "hi-IN",
  },
  {
    title: "Jaipur → Mumbai",
    subtitle: "Direct trains & timings",
    prompt: "Jaipur se Mumbai ke liye direct trains batao",
    lang: "hi-IN",
  },
  {
    title: "Mewar Express 12964",
    subtitle: "Plot full route & stops",
    prompt: "Show all stops and timings for train 12964",
    lang: "en-IN",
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
  audioBase64?: string;
  latency?: LatencyInfo;
}

export default function RailVaaniPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [language, setLanguage] = useState("hi-IN");
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [selectedTrain, setSelectedTrain] = useState<string>("");
  const [routeLabel, setRouteLabel] = useState<string>("");
  const [routeStops, setRouteStops] = useState<RouteStop[]>([]);
  const [loadingRoute, setLoadingRoute] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const autoStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Restore saved chat & language from localStorage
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

  // Save chat (without heavy audioBase64 strings) to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      const slimMessages = messages.map(({ audioBase64: _skip, ...rest }) => rest);
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          messages: slimMessages,
          language,
          selectedTrain,
        })
      );
    } catch {
      // ignore quota errors
    }
  }, [messages, language, selectedTrain, hydrated]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  function buildHistory() {
    return messages.slice(-8).map((m) => ({
      role: m.role,
      content: m.text,
    }));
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
    if (audioRef.current) {
      audioRef.current.pause();
    }
    const audio = new Audio(`data:audio/wav;base64,${b64}`);
    audioRef.current = audio;
    audio.play().catch(() => {});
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
          language_code: chosenLang,
          history: historyPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Backend error");

      const trains: TrainItem[] = data.trains || [];
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: data.reply_text,
          lang: data.detected_language,
          trains,
          audioBase64: data.audio_base64,
          latency: data.latency,
        },
      ]);

      if (trains.length > 0) {
        loadTrainRoute(trains[0].train_number, trains[0].train_name);
      } else {
        const match = text.match(/\b(\d{5})\b/);
        if (match) loadTrainRoute(match[1]);
      }

      playAudio(data.audio_base64);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to reach backend API.");
    } finally {
      setLoading(false);
    }
  }

  async function toggleRecording() {
    if (recording) {
      mediaRecorderRef.current?.stop();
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
        if (autoStopTimerRef.current) clearTimeout(autoStopTimerRef.current);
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
          if (!res.ok) throw new Error(data.detail || "Voice processing failed");

          const trains: TrainItem[] = data.trains || [];
          setMessages((prev) => [
            ...prev,
            {
              id: crypto.randomUUID(),
              role: "user",
              text: data.user_transcript,
              lang: data.detected_language,
            },
            {
              id: crypto.randomUUID(),
              role: "assistant",
              text: data.reply_text,
              lang: data.detected_language,
              trains,
              audioBase64: data.audio_base64,
              latency: data.latency,
            },
          ]);

          if (trains.length > 0) {
            loadTrainRoute(trains[0].train_number, trains[0].train_name);
          }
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

      // Auto-stop at 25s (Saaras sync REST limit is 30s)
      autoStopTimerRef.current = setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, 25000);
    } catch {
      setError("Microphone access denied or unavailable.");
    }
  }

  function resetChat() {
    setMessages([]);
    setRouteStops([]);
    setRouteLabel("");
    setSelectedTrain("");
    setError(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-zinc-950 text-zinc-100">
      {/* Left Sidebar */}
      <aside className="hidden w-56 shrink-0 flex-col border-r border-zinc-800/80 bg-zinc-950 p-3 md:flex">
        <div className="mb-4 flex items-center gap-2 px-1">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
            <TrainFront className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight">RailVaani</div>
            <div className="text-[10px] text-zinc-500">Sarvam AI · Voice Rail</div>
          </div>
        </div>

        <button
          onClick={resetChat}
          className="mb-5 flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800"
        >
          <Plus className="h-3.5 w-3.5" /> New journey chat
        </button>

        <div className="mb-2 flex items-center gap-1.5 px-1 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
          <Globe className="h-3 w-3" /> Indian Languages ({LANGUAGES.length})
        </div>
        <div className="flex flex-wrap gap-1.5 overflow-y-auto">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              onClick={() => setLanguage(l.code)}
              className={`rounded-md px-2 py-1 text-[11px] transition ${
                language === l.code
                  ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                  : "bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        <div className="mt-auto rounded-lg border border-zinc-800/80 bg-zinc-900/50 p-2.5 text-[10px] leading-relaxed text-zinc-500">
          <div className="font-medium text-zinc-300">Grounded Schedule DB</div>
          8,990 stations · 5,208 trains · 416K stops. Zero guessed timings.
        </div>
      </aside>

      {/* Center: Gemini-Style Voice Chat */}
      <main className="flex min-w-0 flex-1 flex-col border-r border-zinc-800/80">
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-zinc-800/80 px-4">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span>Saaras v4 · Sarvam 105B · Bulbul v4</span>
          </div>
          <span className="rounded-md bg-zinc-900 px-2 py-0.5 font-mono text-[10px] text-zinc-400">
            {language}
          </span>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-5">
          {messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-xl flex-col items-center justify-center text-center">
              <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">
                Where are you traveling today?
              </h1>
              <p className="mt-2 max-w-md text-sm text-zinc-400">
                Ask by voice or text in any Indian language. RailVaani queries real schedules and plots the route live on RailRadar.
              </p>

              <div className="mt-6 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
                {SAMPLE_PROMPTS.map((s) => (
                  <button
                    key={s.title}
                    onClick={() => sendText(s.prompt, s.lang)}
                    className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5 text-left transition hover:border-emerald-500/40 hover:bg-zinc-900"
                  >
                    <div className="text-xs font-semibold text-zinc-100">{s.title}</div>
                    <div className="mt-0.5 text-[11px] text-zinc-500">{s.subtitle}</div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-2xl space-y-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      m.role === "user"
                        ? "bg-emerald-600 text-white"
                        : "border border-zinc-800 bg-zinc-900 text-zinc-100"
                    }`}
                  >
                    {m.text}
                  </div>

                  {m.role === "assistant" && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {m.audioBase64 && (
                        <button
                          onClick={() => playAudio(m.audioBase64)}
                          className="flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-[11px] text-emerald-400 hover:bg-zinc-800"
                        >
                          <Volume2 className="h-3 w-3" /> Play voice
                        </button>
                      )}
                      {m.latency && (
                        <span className="flex items-center gap-1 rounded-md bg-zinc-900/80 px-2 py-1 font-mono text-[10px] text-zinc-400">
                          <Clock className="h-3 w-3" />
                          {m.latency.asr_ms ? `ASR ${m.latency.asr_ms}ms · ` : ""}
                          LLM {m.latency.llm_ms}ms · TTS {m.latency.tts_ms}ms · Total {m.latency.total_ms}ms
                        </span>
                      )}
                    </div>
                  )}

                  {m.trains && m.trains.length > 0 && (
                    <div className="mt-2.5 grid w-full max-w-[95%] grid-cols-1 gap-2 sm:grid-cols-2">
                      {m.trains.map((t) => (
                        <button
                          key={t.train_number}
                          onClick={() => loadTrainRoute(t.train_number, t.train_name)}
                          className={`rounded-xl border p-3 text-left transition ${
                            selectedTrain === t.train_number
                              ? "border-emerald-500/70 bg-emerald-500/10"
                              : "border-zinc-800 bg-zinc-900/70 hover:border-zinc-600"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-emerald-400">
                              {t.train_number}
                            </span>
                            <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300">
                              {t.type}
                            </span>
                          </div>
                          <div className="mt-1 truncate text-xs font-medium text-zinc-100">
                            {t.train_name}
                          </div>
                          <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-zinc-400">
                            <span>
                              {t.from_code} {t.departure?.slice(0, 5)}
                            </span>
                            <span>→</span>
                            <span>
                              {t.to_code} {t.arrival?.slice(0, 5)}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
                  Thinking with Sarvam 105B & querying SQLite...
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
        <div className="shrink-0 border-t border-zinc-800/80 p-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendText();
            }}
            className="mx-auto flex max-w-2xl items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900 px-3 py-2 focus-within:border-emerald-500/50"
          >
            <button
              type="button"
              onClick={toggleRecording}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                recording
                  ? "animate-pulse bg-red-500 text-white"
                  : "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
              }`}
              title={recording ? "Stop recording" : "Speak (max 25s)"}
            >
              {recording ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-4 w-4" />}
            </button>

            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                recording
                  ? "Listening... click stop when done"
                  : "Ask in Hindi, Hinglish, Tamil, English..."
              }
              className="flex-1 bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
            />

            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white transition hover:bg-emerald-500 disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </main>

      {/* Right: RailRadar Map + Ordered Stop Timeline */}
      <section className="hidden w-[420px] shrink-0 flex-col bg-zinc-950 p-3 lg:flex xl:w-[480px]">
        <div className="mb-2 flex items-center justify-between px-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
            <MapPin className="h-3.5 w-3.5 text-emerald-400" />
            RailRadar Route View
          </div>
          {loadingRoute && <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />}
        </div>

        <div className="h-[52%] min-h-[260px]">
          <RouteMap stops={routeStops} trainLabel={routeLabel} />
        </div>

        <div className="mt-3 flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
          <div className="border-b border-zinc-800 px-3 py-2 text-[11px] font-medium text-zinc-400">
            Ordered Stop Timeline {routeStops.length > 0 ? `(${routeStops.length} halts)` : ""}
          </div>
          <div className="min-h-0 flex-1">
            <StopTimeline stops={routeStops} />
          </div>
        </div>
      </section>
    </div>
  );
}