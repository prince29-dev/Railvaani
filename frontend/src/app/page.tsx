"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Loader2, Map as MapIcon, Mic, Paperclip, Plus, Send, Square, TrainFront, Volume2, X } from "lucide-react";
import StopTimeline from "@/components/StopTimeline";
import TryEveryPart from "@/components/TryEveryPart";
import type { LiveBadgeInfo, RouteStop } from "@/components/RouteMap";

const RouteMap = dynamic(() => import("@/components/RouteMap"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-xs text-emerald-200/60">Loading map…</div>,
});

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const STORAGE_KEY = "railvaani_chat_v1";
const MAX_RECORD_SECONDS = 25;
const WAKING = "Waking up the RailVaani server — please wait ~15 seconds and try again.";

// code, native name, headline (two parts; the second is underlined), subhead
const LANGS: [string, string, string, string, string][] = [
  ["hi-IN", "हिन्दी", "बोलिए, कहाँ जाना है।", "रेल आपकी भाषा में।", "लाइव स्थिति, सीधी और बदलने वाली ट्रेनें, बस पूछिए।"],
  ["en-IN", "English", "Say where you’re going.", "The railway answers.", "Live status, direct and connecting trains. Just ask."],
  ["ta-IN", "தமிழ்", "எங்கே போக வேண்டும்?", "சொல்லுங்கள்.", "நேரலை நிலை, நேரடி மற்றும் இணைப்பு ரயில்கள்."],
  ["bn-IN", "বাংলা", "কোথায় যাবেন?", "শুধু বলুন।", "লাইভ স্ট্যাটাস, সরাসরি ও সংযোগকারী ট্রেন।"],
  ["mr-IN", "मराठी", "कुठे जायचं आहे?", "फक्त सांगा.", "लाइव्ह स्थिती, थेट आणि जोडणाऱ्या गाड्या."],
  ["gu-IN", "ગુજરાતી", "ક્યાં જવું છે?", "બસ બોલો.", "લાઇવ સ્થિતિ, સીધી અને કનેક્ટિંગ ટ્રેનો."],
  ["te-IN", "తెలుగు", "ఎక్కడికి వెళ్ళాలి?", "చెప్పండి.", "లైవ్ స్థితి, నేరుగా మరియు కనెక్టింగ్ రైళ్లు."],
  ["kn-IN", "ಕನ್ನಡ", "ಎಲ್ಲಿಗೆ ಹೋಗಬೇಕು?", "ಹೇಳಿ.", "ಲೈವ್ ಸ್ಥಿತಿ, ನೇರ ಮತ್ತು ಸಂಪರ್ಕ ರೈಲುಗಳು."],
  ["ml-IN", "മലയാളം", "എങ്ങോട്ടാണ് യാത്ര?", "പറയൂ.", "ലൈവ് നില, നേരിട്ടുള്ളതും കണക്ടിംഗ് ട്രെയിനുകളും."],
  ["pa-IN", "ਪੰਜਾਬੀ", "ਕਿੱਥੇ ਜਾਣਾ ਹੈ?", "ਬੱਸ ਦੱਸੋ।", "ਲਾਈਵ ਸਥਿਤੀ, ਸਿੱਧੀਆਂ ਅਤੇ ਜੋੜਨ ਵਾਲੀਆਂ ਰੇਲਾਂ।"],
  ["od-IN", "ଓଡ଼ିଆ", "କେଉଁଠାକୁ ଯିବେ?", "କେବଳ କୁହନ୍ତୁ।", "ଲାଇଭ୍ ସ୍ଥିତି, ସିଧାସଳଖ ଓ ସଂଯୋଗୀ ଟ୍ରେନ୍।"],
];

const QUICK = [
  ["Live status", "Where is train 12964 right now?"],
  ["Direct trains", "Udaipur to Delhi tonight"],
  ["With a change", "Udaipur to Bhopal with a connection"],
  ["Hidden gems", "Offbeat places to visit by rail in December"],
  ["தமிழ்", "சென்னையிலிருந்து பெங்களூரு ரயில்கள்"],
  ["हिन्दी", "जयपुर के लिए सुबह की ट्रेन"],
];

const STEPS = [
  ["Listen", "Saaras v4 ASR", "11 Indian languages, auto-detected, with a 25s mobile guard."],
  ["Route and verify", "Local SQLite + Haversine", "8,990 stations, 5,208 trains and 416,637 stops, filtered to the travel corridor."],
  ["Track live", "RailRadar", "GPS delay, platform and current station."],
  ["Reason and ground", "Sarvam 105B + Sarvam Prism", "Zero hallucinated schedules: answers come from tool results."],
  ["Speak back", "Bulbul v4 Flash TTS", "The top 2–3 trains, read aloud briefly."],
];

interface TrainItem {
  train_number: string; train_name: string; type: string; from_code: string; to_code: string;
  departure: string; arrival: string; dep_day: number; arr_day: number; running_days: string;
}
interface ConnectionLeg {
  train_number: string; train_name: string; type: string; from_code: string; to_code: string;
  departure: string; arrival: string; est_km?: number | null;
}
interface ConnectionItem {
  hub_code: string; hub_name: string; total_air_km?: number | null; buffer_mins: number;
  transfer_status: "SAFE" | "TIGHT" | "RISKY"; leg1: ConnectionLeg; leg2: ConnectionLeg;
}
interface ExploreItem {
  name: string; state: string; station_code: string; tier?: string; experience?: string;
  ideal_days?: number; direct_trains?: number; direct_train_count?: number; sample_train?: string;
}
interface LatencyInfo { asr_ms?: number; llm_ms?: number; tts_ms?: number; total_ms?: number }
interface ToolCall { tool: string; args: Record<string, unknown> }
interface TicketVerified {
  pnr?: string | null; journey_date?: string | null; travel_class?: string | null;
  train?: { train_number: string; train_name: string; type?: string; source_code?: string; dest_code?: string } | null;
  matched_stations?: { code: string; name: string; state?: string }[];
}
interface TicketResponse {
  job_id: string; filename: string; verified: TicketVerified; live_status?: LiveBadgeInfo | null;
  timings?: LatencyInfo; tool_calls?: ToolCall[];
}
interface TurnResponse {
  reply_text: string; transcript?: string; user_transcript?: string; user_text?: string;
  detected_language?: string; language_code?: string; trains?: TrainItem[]; connections?: ConnectionItem[];
  explore_results?: ExploreItem[]; live_status?: LiveBadgeInfo | null; tool_calls?: ToolCall[];
  timings?: LatencyInfo; latency?: LatencyInfo; audio_base64?: string;
}
interface ChatMessage {
  id: string; role: "user" | "assistant"; text: string; lang?: string; trains?: TrainItem[];
  connections?: ConnectionItem[]; explore?: ExploreItem[]; ticket?: TicketVerified; audioBase64?: string;
  latency?: LatencyInfo; toolCalls?: ToolCall[];
}

// crypto.randomUUID is unavailable on plain-http LAN addresses (phone testing)
const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
const hhmm = (t?: string) => t?.slice(0, 5) ?? "--:--";
const STATUS = { SAFE: "bg-emerald-500 text-emerald-950", TIGHT: "bg-amber-500 text-amber-950", RISKY: "bg-red-500 text-white" };

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, init);
  } catch {
    throw new Error(WAKING);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    if (!data || [502, 503, 504].includes(res.status)) throw new Error(WAKING);
    const d: unknown = data.detail;
    throw new Error(typeof d === "string" ? d : Array.isArray(d) && d[0]?.msg ? String(d[0].msg) : "The server could not complete that request.");
  }
  return data as T;
}

const toReply = (d: TurnResponse): ChatMessage => ({
  id: uid(), role: "assistant", text: d.reply_text, lang: d.detected_language || d.language_code,
  trains: d.trains || [], connections: d.connections || [], explore: d.explore_results || [],
  audioBase64: d.audio_base64, latency: d.latency || d.timings, toolCalls: d.tool_calls || [],
});

export default function RailVaaniPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [language, setLanguage] = useState("hi-IN");
  const [stages, setStages] = useState<string[] | null>(null);
  const [stage, setStage] = useState(0);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [selectedTrain, setSelectedTrain] = useState("");
  const [routeLabel, setRouteLabel] = useState("");
  const [routeStops, setRouteStops] = useState<RouteStop[]>([]);
  const [liveInfo, setLiveInfo] = useState<LiveBadgeInfo | null>(null);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [wide, setWide] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [tick, setTick] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const autoStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const routeRequest = useRef(0);
  const ticketInputRef = useRef<HTMLInputElement | null>(null);

  const loading = stages !== null;
  const busy = loading || recording;
  const lang = LANGS.find((l) => l[0] === language) ?? LANGS[1];
  const started = messages.length > 0 || loading;

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (Array.isArray(saved?.messages)) setMessages(saved.messages);
      if (typeof saved?.language === "string") setLanguage(saved.language);
      if (saved?.selectedTrain) void loadTrainRoute(saved.selectedTrain);
    } catch {
      // ignore corrupted storage
    }
    setHydrated(true);
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => {
      mq.removeEventListener("change", sync);
      clearRecordingTimers();
      const r = mediaRecorderRef.current;
      if (r?.state === "recording") {
        r.onstop = null;
        r.stream.getTracks().forEach((t) => t.stop());
      }
      audioRef.current?.pause();
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const slim = messages.map(({ audioBase64: _audio, ticket, ...rest }) => ({
        ...rest, ticket: ticket && { ...ticket, pnr: null },
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ messages: slim, language, selectedTrain }));
    } catch {
      // ignore quota errors
    }
  }, [messages, language, selectedTrain, hydrated]);

  useEffect(() => {
    if (started) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, started]);

  useEffect(() => {
    setStage(0);
    if (!stages) return;
    const id = setInterval(() => setStage((s) => Math.min(s + 1, stages.length - 1)), 1500);
    return () => clearInterval(id);
  }, [stages]);

  useEffect(() => {
    if (started || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setTick((t) => t + 1), 5000);
    return () => clearInterval(id);
  }, [started]);

  function clearRecordingTimers() {
    if (autoStopTimerRef.current) clearTimeout(autoStopTimerRef.current);
    if (countdownRef.current) clearInterval(countdownRef.current);
    autoStopTimerRef.current = countdownRef.current = null;
    setRecordSeconds(0);
  }

  const history = () => messages.slice(-8).map((m) => ({ role: m.role, content: m.text }));

  async function loadTrainRoute(trainNumber: string, fallbackName = "") {
    const request = ++routeRequest.current;
    setSelectedTrain(trainNumber);
    setLoadingRoute(true);
    try {
      const data = await api<{ train?: { train_number: string; train_name: string }; stops?: RouteStop[] }>(
        `/api/train/${encodeURIComponent(trainNumber)}/route`
      );
      if (request !== routeRequest.current) return;
      setRouteStops(data.stops || []);
      setRouteLabel(data.train ? `${data.train.train_number} · ${data.train.train_name}` : `${trainNumber} ${fallbackName}`);
    } catch {
      if (request !== routeRequest.current) return;
      setRouteStops([]);
      setRouteLabel("");
      setError(`Could not load the route for train ${trainNumber}. Tap the train to retry.`);
    } finally {
      if (request === routeRequest.current) setLoadingRoute(false);
    }
  }

  function showRoute(num: string, name: string) {
    setLiveInfo(null);
    setMapOpen(true);
    void loadTrainRoute(num, name);
  }

  function playAudio(b64?: string) {
    if (!b64) return;
    audioRef.current?.pause();
    audioRef.current = new Audio(`data:audio/wav;base64,${b64}`);
    audioRef.current.play().catch(() => {});
  }

  function syncMapFromResponse(data: TurnResponse, query: string) {
    if (data.live_status) {
      setLiveInfo(data.live_status);
      if (data.live_status.trainNumber) void loadTrainRoute(data.live_status.trainNumber);
      return;
    }
    const leg = data.connections?.[0]?.leg1;
    const train = leg ?? data.trains?.[0];
    const num = train?.train_number ?? query.match(/\b\d{5}\b/)?.[0];
    if (!num) return;
    setLiveInfo(null);
    void loadTrainRoute(num, train?.train_name);
  }

  async function sendText(promptText?: string, langOverride?: string) {
    const text = (promptText ?? input).trim();
    if (!text || busy) return;
    const code = langOverride || language;
    const past = history();
    setError(null);
    setInput("");
    if (langOverride) setLanguage(langOverride);
    setMessages((p) => [...p, { id: uid(), role: "user", text, lang: code }]);
    setStages(["Reading your question…", "Searching 416,637 stops…", "Checking live RailRadar data…", "Preparing Bulbul v4 voice…"]);
    try {
      const data = await api<TurnResponse>("/api/chat-turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, text, language_code: code, history: past }),
      });
      setMessages((p) => [...p, toReply(data)]);
      syncMapFromResponse(data, text);
      playAudio(data.audio_base64);
    } catch (e) {
      setInput(text);
      setError(e instanceof Error ? e.message : WAKING);
    } finally {
      setStages(null);
    }
  }

  // Demo tickets that call their REST endpoint directly, without the LLM
  async function direct(kind: "connecting" | "explore") {
    if (busy) return;
    const connecting = kind === "connecting";
    const path = connecting ? "/api/connecting?origin=Udaipur&destination=Bhopal" : "/api/explore?month=12&tier=hidden_gem";
    const question = connecting ? "Udaipur → Bhopal with a connection" : "Hidden gems by rail in December";
    setError(null);
    setStages(["Searching 416,637 stops…"]);
    const t0 = performance.now();
    try {
      const data = await api<{ count: number; connections?: ConnectionItem[]; destinations?: ExploreItem[] }>(path);
      const reply: ChatMessage = {
        id: uid(), role: "assistant",
        text: data.count
          ? connecting ? `Found ${data.count} connecting options from Udaipur to Bhopal.` : `Found ${data.count} hidden gems for December.`
          : "No matches found. Try asking in your own words below.",
        connections: data.connections || [], explore: data.destinations || [],
        latency: { total_ms: Math.round(performance.now() - t0) },
        toolCalls: [{ tool: `GET ${path.split("?")[0]}`, args: Object.fromEntries(new URLSearchParams(path.split("?")[1])) }],
      };
      setMessages((p) => [...p, { id: uid(), role: "user", text: question }, reply]);
      syncMapFromResponse({ reply_text: "", connections: data.connections }, "");
    } catch (e) {
      setError(e instanceof Error ? e.message : WAKING);
    } finally {
      setStages(null);
    }
  }

  async function toggleRecording() {
    if (recording) {
      if (mediaRecorderRef.current?.state === "recording") mediaRecorderRef.current.stop();
      return;
    }
    if (loading) return;
    let stream: MediaStream | undefined;
    try {
      setError(null);
      const past = history();
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const live = stream;
      const recorder = new MediaRecorder(live);
      if (mediaRecorderRef.current?.state === "recording") {
        live.getTracks().forEach((t) => t.stop());
        return;
      }
      audioRef.current?.pause();
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        setRecording(false);
        clearRecordingTimers();
        live.getTracks().forEach((t) => t.stop());
        const type = recorder.mimeType || "audio/webm";
        const form = new FormData();
        form.append("file", new Blob(chunksRef.current, { type }), type.includes("mp4") ? "voice.mp4" : "voice.webm");
        form.append("history", JSON.stringify(past));
        setStages(["Listening & transcribing…", "Searching 416,637 stops…", "Checking live RailRadar data…", "Preparing Bulbul v4 voice…"]);
        try {
          const data = await api<TurnResponse>("/api/voice-turn", { method: "POST", body: form });
          const said = data.user_transcript || data.user_text || data.transcript || "";
          setMessages((p) => [...p, { id: uid(), role: "user", text: said }, toReply(data)]);
          syncMapFromResponse(data, said);
          playAudio(data.audio_base64);
        } catch (e) {
          setError(e instanceof Error ? e.message : WAKING);
        } finally {
          setStages(null);
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      countdownRef.current = setInterval(() => setRecordSeconds((s) => Math.min(s + 1, MAX_RECORD_SECONDS)), 1000);
      autoStopTimerRef.current = setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, MAX_RECORD_SECONDS * 1000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      clearRecordingTimers();
      setError("Microphone unavailable. Allow mic access in your browser, or type your question.");
    }
  }

  async function uploadTicket(file: File) {
    if (busy) return;
    setError(null);
    setMessages((p) => [...p, { id: uid(), role: "user", text: `Uploaded ticket: ${file.name}` }]);
    setStages(["Uploading ticket to Sarvam Document AI…", "Parsing tables & text…", "Verifying train number in SQLite…", "Checking live RailRadar GPS…"]);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("language", language);
      const data = await api<TicketResponse>("/api/analyze-ticket", { method: "POST", body: form });
      const v = data.verified;
      const tr = v?.train;
      const summary = tr
        ? `Ticket verified for ${tr.train_number} ${tr.train_name}${v.journey_date ? ` (${v.journey_date})` : ""}${v.travel_class ? ` · Class ${v.travel_class}` : ""}. Loading its route.`
        : `Parsed ${data.filename}, but could not match a verified 5-digit train number in our database. Try a clearer IRCTC PDF or screenshot.`;
      setMessages((p) => [...p, { id: uid(), role: "assistant", text: summary, ticket: v, latency: data.timings, toolCalls: data.tool_calls || [] }]);
      if (tr?.train_number) {
        setLiveInfo(data.live_status ?? null);
        void loadTrainRoute(tr.train_number, tr.train_name);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not analyze this ticket right now.");
    } finally {
      setStages(null);
    }
  }

  async function tryTranslateDemo() {
    if (busy) return;
    const sample = "Train 12964 Mewar Express is currently on time from Udaipur City to Hazrat Nizamuddin.";
    const target = language === "en-IN" ? "hi-IN" : language;
    setError(null);
    setStages(["Translating live alert with Sarvam Translate…"]);
    const t0 = performance.now();
    try {
      const data = await api<{ translated_text: string; model: string; cached?: boolean }>("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: sample, source_language_code: "en-IN", target_language_code: target }),
      });
      setMessages((p) => [
        ...p,
        { id: uid(), role: "user", text: `Translate (${target}): ${sample}` },
        {
          id: uid(),
          role: "assistant",
          text: data.translated_text,
          lang: target,
          latency: { total_ms: Math.round(performance.now() - t0) },
          toolCalls: [{ tool: "POST /api/translate", args: { model: data.model, target_language_code: target, cached: data.cached } }],
        },
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : WAKING);
    } finally {
      setStages(null);
    }
  }

  function resetChat() {
    routeRequest.current++;
    audioRef.current?.pause();
    setMessages([]); setRouteStops([]); setRouteLabel(""); setSelectedTrain("");
    setLiveInfo(null); setError(null); setMapOpen(false); setLoadingRoute(false);
  }

  const composer = (
    <div className="w-full">
      {error && <div role="alert" className="mb-2 rounded-lg border border-amber-500/50 bg-[#2a1f06] px-3 py-2 text-sm text-amber-100">{error}</div>}
      <form
        onSubmit={(e) => { e.preventDefault(); void sendText(); }}
        className={`rounded-2xl bg-[#f8fafc] p-2 text-[#06231b] shadow-2xl shadow-black/40 ring-emerald-500 focus-within:ring-4 ${started ? "flex flex-wrap items-center justify-end gap-2 sm:flex-nowrap" : ""}`}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          aria-label="Your journey question"
          placeholder={recording ? "Listening…" : "Udaipur → Delhi tonight?"}
          className={`min-w-0 flex-1 bg-transparent px-3 outline-none placeholder:text-slate-500 focus-visible:outline-none ${started ? "basis-full py-2 text-base sm:basis-0" : "w-full py-5 text-lg"}`}
        />
        <div className="flex items-center justify-end gap-2">
          <input
            ref={ticketInputRef}
            type="file"
            accept=".pdf,image/png,image/jpeg,image/tiff"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void uploadTicket(f);
            }}
          />
          <button
            type="button"
            onClick={() => ticketInputRef.current?.click()}
            disabled={busy}
            aria-label="Upload IRCTC ticket PDF or photo"
            title="Upload IRCTC ticket (PDF / photo)"
            className="flex h-11 min-w-11 items-center justify-center rounded-xl bg-emerald-900/10 hover:bg-emerald-900/20 disabled:opacity-40"
          >
            <Paperclip className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={toggleRecording}
            disabled={loading}
            aria-label={recording ? "Stop recording" : "Speak your question"}
            className={`flex h-11 min-w-11 items-center justify-center gap-2 rounded-xl px-3 font-semibold disabled:opacity-40 ${recording ? "bg-red-500 text-white" : "bg-emerald-900/10"}`}
          >
            {recording ? (
              <><Square className="h-4 w-4" /><span className="tabular-nums">{MAX_RECORD_SECONDS - recordSeconds}s</span></>
            ) : <Mic className="h-5 w-5" />}
          </button>
          <button type="submit" disabled={busy || !input.trim()} className="flex h-11 items-center gap-2 rounded-xl bg-emerald-500 px-4 font-bold text-emerald-950 hover:bg-emerald-400 disabled:opacity-50">
            <Send className="h-4 w-4" /><span className={started ? "sr-only" : ""}>Find trains</span>
          </button>
        </div>
      </form>
    </div>
  );

  const tickets = [
    { head: "12964 Mewar Express", sub: "Live GPS and delay", tag: "हिन्दी", color: "bg-amber-500", tilt: "-rotate-2",
      go: () => sendText("12964 मेवाड़ एक्सप्रेस अभी कहाँ है और कितनी लेट है?", "hi-IN") },
    { head: "UDZ → MDS → BPL", sub: "Split route with one change", tag: "SAFE · 122m", color: "bg-emerald-500", tilt: "rotate-2", go: () => direct("connecting") },
    { head: "Explore Hidden Gems", sub: "Offbeat rail trips in December", tag: "December", color: "bg-sky-300", tilt: "-rotate-1", go: () => direct("explore") },
    { head: "Chennai → Bengaluru", sub: "சென்னை முதல் பெங்களூரு", tag: "தமிழ்", color: "bg-orange-300", tilt: "rotate-1",
      go: () => sendText("சென்னையிலிருந்து பெங்களூரு செல்லும் ரயில்கள் எவை?", "ta-IN") },
  ];

  const latestAssistant = messages.length - 1;

  return (
    <div className="flex h-dvh flex-col overflow-hidden rosette">
      <link rel="stylesheet" precedence="default" href="https://fonts.googleapis.com/css2?family=Anek+Latin:wght@400;600;700&family=Anek+Devanagari:wght@400;600;700&family=Anek+Tamil:wght@400;600;700&family=Anek+Bangla:wght@400;600;700&family=Anek+Gujarati:wght@400;600;700&family=Anek+Telugu:wght@400;600;700&family=Anek+Kannada:wght@400;600;700&family=Anek+Malayalam:wght@400;600;700&family=Anek+Gurmukhi:wght@400;600;700&family=Anek+Odia:wght@400;600;700&display=swap" />
      <header className="safe-top flex h-14 shrink-0 items-center gap-2 border-b border-emerald-500/20 px-3 sm:px-6">
        <TrainFront className="h-6 w-6 shrink-0 text-amber-500" />
        <span className="display mr-auto text-2xl max-[359px]:text-[0px]">RailVaani</span>
        {!started && (
          <nav className="mr-auto hidden gap-8 md:flex">
            {[["home", "Home"], ["trips", "Demo trips"], ["how", "How it works"]].map(([id, label]) => (
              <a key={id} href={`#${id}`} className="border-b-2 border-transparent py-1 hover:border-amber-500">{label}</a>
            ))}
          </nav>
        )}
        <span
          title={error === WAKING ? "Server waking up" : "Ready"}
          className={`h-2.5 w-2.5 shrink-0 rounded-full ${error === WAKING ? "bg-amber-500" : "bg-emerald-500 shadow-[0_0_10px_#10b981]"}`}
        />
        <select value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Language" className="rounded-full border border-emerald-500/40 bg-[#061d17] px-3 py-1.5 text-sm">
          {LANGS.map((l) => <option key={l[0]} value={l[0]}>{l[1]}</option>)}
        </select>
        {started && (
          <button onClick={resetChat} disabled={busy} className="btn" aria-label="New journey"><Plus className="h-4 w-4" /><span className="hidden sm:inline">New journey</span></button>
        )}
        {started && (
          <button onClick={() => setMapOpen(!mapOpen)} className="btn lg:!hidden" aria-label="Toggle route map">
            {mapOpen ? <X className="h-4 w-4" /> : <MapIcon className="h-4 w-4" />}
          </button>
        )}
      </header>

      {!started ? (
        <main className="flex-1 overflow-y-auto">
          <section id="home" className="relative overflow-hidden px-4 pb-14 pt-10 sm:px-10 lg:pt-16">
            <div className="relative mx-auto max-w-6xl">
              <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
              <div className="min-w-0">
                <h1 lang={lang[0]} className="display text-4xl sm:text-7xl">
                  {lang[2]}{" "}
                  <span className="relative inline-block">
                    {lang[3]}
                    <svg aria-hidden viewBox="0 0 300 16" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full text-emerald-500" fill="none" stroke="currentColor" strokeLinecap="round">
                      <path d="M3 9C80 3 190 3 297 6" strokeWidth="4" /><path d="M50 14C120 10 200 9 262 11" strokeWidth="2" />
                    </svg>
                  </span>
                </h1>
                <p lang={lang[0]} className="mb-7 mt-6 text-lg text-emerald-100/80">{lang[4]}</p>
                {composer}
                <div className="mt-5 grid grid-cols-2 gap-x-6 sm:grid-cols-3">
                  {QUICK.map(([label, question]) => (
                    <button key={label} disabled={busy} onClick={() => setInput(question)} className="border-t border-emerald-100/25 py-3 text-left font-semibold hover:text-amber-300">{label}</button>
                  ))}
                </div>
              </div>
              <div className="min-w-0 rotate-1 rounded-2xl border-4 border-amber-500 bg-[#06140f] p-4 shadow-2xl shadow-black/60">
                <p className="mb-3 flex justify-between text-xl font-bold text-amber-400"><span>पूछिए · Try asking</span><TrainFront aria-hidden className="h-6 w-6" /></p>
                {[0, 1, 2, 3].map((row) => {
                  const [label, question] = QUICK[(tick + row) % QUICK.length];
                  return (
                    <button key={`${tick}-${row}`} disabled={busy} onClick={() => setInput(question)} style={{ animationDelay: `${row * 90}ms` }} className="flap mb-2 block w-full rounded-md px-3 py-3 text-left last:mb-0">
                      <span className="block text-xs text-amber-400">{label}</span>
                      <span className="block truncate text-lg font-semibold">{question}</span>
                    </button>
                  );
                })}
              </div>
              </div>
              <div id="trips" className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {tickets.map((t) => (
                  <button key={t.head} onClick={() => void t.go()} disabled={busy} className={`${t.tilt} text-left drop-shadow-xl transition-transform duration-200 hover:-translate-y-1 hover:rotate-0 focus-visible:rotate-0`}>
                    <span className="ticket flex h-44 flex-col rounded-lg">
                      <span className={`h-2 rounded-t-lg ${t.color}`} />
                      <span className="flex-1 px-4 pt-3">
                        <span className="display block text-lg">{t.head}</span>
                        <span className="mt-1 block text-sm opacity-75">{t.sub}</span>
                      </span>
                      <span className="tear mx-3 flex items-center justify-between py-3 text-xs font-bold">
                        <span className={`rounded px-2 py-1 ${t.color}`}>{t.tag}</span>
                        <span aria-hidden className="h-6 w-20 bg-[repeating-linear-gradient(90deg,#06231b_0_2px,transparent_2px_4px,#06231b_4px_5px,transparent_5px_8px)]" />
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>
          <section id="how" className="bg-[#06231b]/80 px-4 py-12 sm:px-10">
            <div className="mx-auto max-w-6xl">
              <h2 className="display mb-6 text-3xl">Inside How RailVaani Works</h2>
              <ol className="border-t border-emerald-100/20">
                {STEPS.map(([name, tech, text], i) => (
                  <li key={name} className="grid grid-cols-[2.5rem_1fr] gap-x-3 border-b border-emerald-100/20 py-4 md:grid-cols-[3rem_1fr_1.4fr]">
                    <span className="display row-span-2 text-4xl italic text-amber-500 md:row-span-1">{i + 1}</span>
                    <div><h3 className="display text-xl">{name}</h3><p className="text-xs text-emerald-300">{tech}</p></div>
                    <p className="text-sm leading-relaxed text-emerald-50/80">{text}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>
          <TryEveryPart
            onLiveTrain={() => void sendText("12964 मेवाड़ एक्सप्रेस अभी कहाँ है और कितनी लेट है?", "hi-IN")}
            onConnecting={() => void direct("connecting")}
            onScanTicket={() => ticketInputRef.current?.click()}
            onVoice={() => void toggleRecording()}
            onTranslate={() => void tryTranslateDemo()}
            onExplore={() => void direct("explore")}
          />
        </main>
      ) : (
        <div className="flex min-h-0 flex-1">
          <main className={`min-w-0 flex-1 flex-col ${mapOpen && !wide ? "hidden" : "flex"}`}>
            <div className="flex-1 space-y-5 overflow-y-auto px-3 py-5 sm:px-6" aria-live="polite">
              {messages.map((m, mi) => m.role === "user" ? (
                <div key={m.id} className="ml-auto w-fit max-w-[85%] break-words rounded-2xl rounded-br-sm bg-[#f4f3ee] px-4 py-2.5 text-[#06231b]">{m.text}</div>
              ) : (
                <div key={m.id} className="mx-auto max-w-2xl space-y-3">
                  <div className="w-fit max-w-full whitespace-pre-wrap break-words rounded-2xl rounded-bl-sm border border-emerald-500/25 bg-[#0a2a21] px-4 py-3 leading-relaxed">{m.text}</div>
                  <div className="flex flex-wrap items-start gap-2">
                    <button onClick={() => playAudio(m.audioBase64)} disabled={!m.audioBase64} title={m.audioBase64 ? "" : "Audio is not stored for this reply"} className="btn">
                      <Volume2 className="h-3.5 w-3.5" />{m.audioBase64 ? "Play voice" : "No audio"}
                    </button>
                    <details className="group min-w-0 max-w-full text-xs open:w-full">
                      <summary className="btn cursor-pointer list-none">
                        Who checked this{m.latency?.total_ms != null && `: ${m.latency.total_ms}ms`}
                        <ChevronDown className="h-3.5 w-3.5 group-open:rotate-180" />
                      </summary>
                      <div className="mt-2 rounded-lg bg-black/30 p-3">
                        <dl className="mb-2 flex flex-wrap gap-x-4 gap-y-1">
                          {(["asr_ms", "llm_ms", "tts_ms", "total_ms"] as const).map((k) => (
                            <div key={k} className="flex gap-1">
                              <dt className="text-emerald-300">{k === "total_ms" ? "Total" : k.slice(0, 3).toUpperCase()}</dt>
                              <dd>{m.latency?.[k] != null ? `${m.latency[k]}ms` : "n/a"}</dd>
                            </div>
                          ))}
                        </dl>
                        <pre className="overflow-x-auto font-mono text-[11px]">{JSON.stringify(m.toolCalls ?? [], null, 2)}</pre>
                        {!m.toolCalls?.length && <p className="mt-1 text-amber-300">No tool calls were reported for this reply.</p>}
                      </div>
                    </details>
                  </div>

                  {!!m.trains?.length && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {m.trains.map((t, i) => (
                        <button key={`${t.train_number}-${i}`} onClick={() => showRoute(t.train_number, t.train_name)} className={`rounded-lg text-left ${selectedTrain === t.train_number ? "ring-2 ring-emerald-500" : ""}`}>
                          <span className="ticket block rounded-lg px-4 py-3">
                            <span className="flex justify-between gap-2 text-xs font-bold">
                              <span>{t.train_number}{i === 0 && " · Best choice"}</span>
                              <span className={`rounded px-1.5 ${/raj/i.test(t.type) ? "bg-amber-500" : "bg-emerald-900/10"}`}>{t.type}</span>
                            </span>
                            <span className="display mt-1 block truncate">{t.train_name}</span>
                            <span className="tear mt-3 flex justify-between pt-2 text-sm tabular-nums">
                              <span><b>{t.from_code}</b> {hhmm(t.departure)}</span>
                              <span><b>{t.to_code}</b> {hhmm(t.arrival)}</span>
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {m.connections?.map((c, i) => (
                    <article key={`${c.hub_code}-${i}`} className="ticket rounded-lg p-4">
                      {[c.leg1, c.leg2].map((leg, n) => (
                        <div key={n}>
                          {n === 1 && (
                            <div className="tear my-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-b-emerald-950/25 py-2 text-sm">
                              <span>Change at <b>{c.hub_name} ({c.hub_code})</b>, {c.buffer_mins} min</span>
                              <span className={`rounded px-2 py-0.5 text-xs font-black ${STATUS[c.transfer_status]}`}>{c.transfer_status}</span>
                            </div>
                          )}
                          <p className="text-xs font-bold opacity-70">Leg {n + 1} · {leg.train_number} {leg.type}</p>
                          <p className="display">{leg.train_name}</p>
                          <p className="flex justify-between text-sm tabular-nums">
                            <span><b>{leg.from_code}</b> {hhmm(leg.departure)}</span>
                            <span><b>{leg.to_code}</b> {hhmm(leg.arrival)}</span>
                          </p>
                        </div>
                      ))}
                      <div className="mt-3 flex flex-wrap gap-2">
                        {[c.leg1, c.leg2].map((leg, n) => (
                          <button key={n} className="btn" onClick={() => showRoute(leg.train_number, leg.train_name)}>
                            <MapIcon className="h-3.5 w-3.5" />View Leg {n + 1} Map
                          </button>
                        ))}
                      </div>
                    </article>
                  ))}

                  {m.ticket?.train && (
                    <button onClick={() => showRoute(m.ticket!.train!.train_number, m.ticket!.train!.train_name)} className="block w-full max-w-md rounded-lg text-left">
                      <span className="ticket block rounded-lg px-4 py-3">
                        <span className="flex justify-between gap-2 text-xs font-bold">
                          <span className="rounded bg-emerald-500 px-2 py-0.5 text-emerald-950">TICKET VERIFIED</span>
                          {m.ticket.travel_class && <span className="rounded bg-amber-500 px-2 py-0.5 text-amber-950">{m.ticket.travel_class}</span>}
                        </span>
                        <span className="display mt-2 block text-lg">{m.ticket.train.train_number} · {m.ticket.train.train_name}</span>
                        <span className="tear mt-3 flex flex-wrap justify-between gap-2 pt-2 text-xs font-semibold tabular-nums">
                          {m.ticket.journey_date && <span>Date: {m.ticket.journey_date}</span>}
                          {m.ticket.pnr && <span>PNR: {m.ticket.pnr}</span>}
                        </span>
                      </span>
                    </button>
                  )}

                  {!!m.explore?.length && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {m.explore.map((d, i) => {
                        const count = d.direct_trains ?? d.direct_train_count;
                        return (
                          <button key={`${d.station_code}-${i}`} disabled={busy} onClick={() => void sendText(`Trains to ${d.name} (${d.station_code})`)} className="rounded-lg border-l-4 border-amber-500 bg-[#0a2a21] p-3 text-left hover:bg-[#0f3a2d]">
                            <span className="display block text-lg">{d.name}</span>
                            <span className="block text-xs text-emerald-300">
                              {d.state}, {d.station_code}{d.ideal_days ? ` · ${d.ideal_days} days` : ""}{count != null ? ` · ${count} direct trains` : ""}
                            </span>
                            {d.experience && <span className="mt-1 line-clamp-3 block text-sm text-emerald-50/80">{d.experience}</span>}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {mi === latestAssistant && !wide && routeStops.length > 0 && (
                    <button className="btn" onClick={() => setMapOpen(true)}><MapIcon className="h-3.5 w-3.5" />Show route and stops</button>
                  )}
                </div>
              ))}
              {stages && (
                <div role="status" className="mx-auto flex max-w-2xl items-center gap-2 text-sm text-emerald-200">
                  <Loader2 className="h-4 w-4 animate-spin" />{stages[Math.min(stage, stages.length - 1)]}
                </div>
              )}
              <div ref={bottomRef} />
            </div>
            <div className="safe-bottom mx-auto w-full max-w-2xl shrink-0 p-3">{composer}</div>
          </main>

          {(wide || mapOpen) && (
            <aside className="flex w-full min-w-0 flex-col gap-3 border-emerald-500/20 p-3 lg:w-[440px] lg:shrink-0 lg:border-l xl:w-[500px]">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="truncate font-semibold">{routeLabel || "Route view"}</span>
                {loadingRoute ? <Loader2 className="h-4 w-4 animate-spin" /> : liveInfo?.isLive && <span className="rounded bg-emerald-500 px-2 text-xs font-bold text-emerald-950">LIVE</span>}
              </div>
              <div className="h-[50%] min-h-[220px]">
                <RouteMap stops={routeStops} trainLabel={routeLabel} liveInfo={liveInfo} />
              </div>
              <div className="min-h-0 flex-1 overflow-hidden rounded-xl border border-emerald-500/20 bg-[#061d17]">
                <StopTimeline stops={routeStops} activeStationCode={liveInfo?.currentStationCode} />
              </div>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}