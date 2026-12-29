"use client";

interface TryItem {
  title: string;
  tech: string;
  desc: string;
  action: () => void;
  cta?: string;
}

interface TryEveryPartProps {
  onLiveTrain: () => void;
  onConnecting: () => void;
  onScanTicket: () => void;
  onVoice: () => void;
  onTranslate: () => void;
  onExplore: () => void;
}

export default function TryEveryPart({
  onLiveTrain,
  onConnecting,
  onScanTicket,
  onVoice,
  onTranslate,
  onExplore,
}: TryEveryPartProps) {
  const items: TryItem[] = [
    {
      title: "Track a live train",
      tech: "Sarvam 105B · RailRadar GPS",
      desc: "Check 12964 Mewar Express with real-time delay, platform, and route map.",
      action: onLiveTrain,
    },
    {
      title: "Find a split-route connection",
      tech: "SQLite · Haversine · 12306 Buffers",
      desc: "Udaipur → Mandasor → Bhopal with SAFE / TIGHT / RISKY transfer windows.",
      action: onConnecting,
    },
    {
      title: "Scan an IRCTC ticket PDF",
      tech: "Sarvam Document AI",
      desc: "Upload a ticket PDF or screenshot to extract and verify train & station codes.",
      action: onScanTicket,
      cta: "Upload",
    },
    {
      title: "Ask out loud in your language",
      tech: "Saaras v4 · Dictate · Bulbul v4 Flash",
      desc: "Speak up to 25 seconds in 11 Indian languages and hear the top 2–3 trains.",
      action: onVoice,
      cta: "Speak",
    },
    {
      title: "Translate a live rail update",
      tech: "Mayura · Sarvam Translate",
      desc: "Convert an English live train alert into Hindi via /api/translate.",
      action: onTranslate,
    },
    {
      title: "Explore hidden gems by train",
      tech: "SQLite · 22 Verified Stations",
      desc: "Discover offbeat December rail trips with real direct train counts (zero LLM cost).",
      action: onExplore,
    },
  ];

  return (
    <section
      id="try-every-part"
      className="mx-auto mt-12 w-full max-w-5xl px-4 pb-16 sm:px-6"
    >
      <div className="mb-6">
        <h2 className="font-serif text-3xl font-bold tracking-tight text-[#f4f3ee] sm:text-4xl">
          Try every part
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-emerald-100/75">
          Six live features, one tap each — powered by Sarvam AI, 416,637 verified
          Indian Railways stops, and real-time RailRadar GPS.
        </p>
      </div>

      <div className="divide-y divide-emerald-200/15 border-y border-emerald-200/15">
        {items.map((item) => (
          <div
            key={item.title}
            className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="sm:w-64">
              <h3 className="text-base font-semibold text-[#f4f3ee]">{item.title}</h3>
              <p className="text-xs font-medium text-amber-400/90">{item.tech}</p>
            </div>
            <p className="flex-1 text-sm text-emerald-100/70 sm:px-6">{item.desc}</p>
            <button
              type="button"
              onClick={item.action}
              className="w-fit shrink-0 rounded-md border border-emerald-200/35 px-4 py-1.5 text-xs font-semibold text-[#f4f3ee] transition hover:border-amber-400 hover:bg-amber-400/10 hover:text-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              {item.cta ?? "Try it"}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
