"use client";

import { useEffect, useRef, useState } from "react";
import type { RouteStop } from "./RouteMap";

interface StopTimelineProps {
  stops: RouteStop[];
  activeStationCode?: string;
}

// distance is optional: not every route response carries it
type TimelineStop = RouteStop & { distance?: number | null };

const time = (t: string | null) => t?.slice(0, 5) || "—";

export default function StopTimeline({ stops, activeStationCode }: StopTimelineProps) {
  const [query, setQuery] = useState("");
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const currentRef = useRef<HTMLLIElement | null>(null);
  const list: TimelineStop[] = stops;
  const code = activeStationCode?.toUpperCase();
  const active = list.findIndex((s) => s.station_code.toUpperCase() === code);
  const overnight = list.some((s) => s.journey_day > 1);
  const q = query.trim().toLowerCase();

  useEffect(() => setQuery(""), [stops]);

  // scroll only this panel, never the page
  useEffect(() => {
    const box = scrollRef.current;
    const row = currentRef.current;
    if (!box || !row) return;
    const offset = row.getBoundingClientRect().top - box.getBoundingClientRect().top;
    box.scrollTo({ top: box.scrollTop + offset - box.clientHeight / 2, behavior: "smooth" });
  }, [stops, code]);

  if (!list.length) {
    return (
      <div className="grid h-full place-items-center p-6 text-center text-sm text-emerald-100/60">
        Tap any train card to inspect its ordered halt timeline.
      </div>
    );
  }

  const rows = list
    .map((stop, i) => ({ stop, i }))
    .filter(({ stop }) => `${stop.station_name} ${stop.station_code}`.toLowerCase().includes(q));

  return (
    <div ref={scrollRef} className="h-full overflow-y-auto">
      <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-emerald-500/20 bg-[#061d17] px-3 py-2">
        <span className="shrink-0 text-xs font-bold text-[#f4f3ee]">{list.length} stops</span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter station…"
          aria-label="Filter station"
          className="min-w-0 flex-1 rounded-md border border-emerald-500/30 bg-[#041612] px-2 py-1 text-base text-[#f4f3ee] sm:text-xs"
        />
      </div>
      {!rows.length && <p className="p-4 text-center text-xs text-emerald-100/60">No station matches “{query}”.</p>}
      <ol className="px-3 py-2">
        {rows.map(({ stop, i }) => {
          const current = i === active;
          const passed = active >= 0 && i < active;
          const prev = list[i - 1]?.distance;
          const delta = typeof stop.distance === "number" && typeof prev === "number" ? stop.distance - prev : NaN;
          return (
            <li
              key={`${stop.station_code}-${stop.sequence}`}
              ref={current ? currentRef : undefined}
              className={`grid grid-cols-[3rem_1rem_minmax(0,1fr)] gap-x-2 ${current ? "rounded-lg bg-amber-500/10" : ""}`}
            >
              <div className="py-2 text-right font-mono text-[11px] tabular-nums">
                <div aria-label="Arrival" className="text-[#f4f3ee]">{i === 0 ? "START" : time(stop.arrival_time)}</div>
                <div aria-label="Departure" className="text-emerald-300/70">{i === list.length - 1 ? "END" : time(stop.departure_time)}</div>
              </div>
              <div className="relative flex justify-center">
                <span className={`absolute inset-y-0 w-0.5 ${passed ? "bg-emerald-800" : "bg-emerald-500/50"}`} />
                <span
                  className={`relative mt-3 h-3 w-3 rounded-full border-2 ${
                    current ? "animate-pulse border-amber-200 bg-amber-500 shadow-[0_0_12px_#f59e0b]"
                      : passed ? "border-emerald-800 bg-emerald-700"
                      : "border-emerald-500 bg-[#f4f3ee]"
                  }`}
                />
              </div>
              <div className={`min-w-0 py-2 ${passed ? "opacity-55" : ""}`}>
                <div className="truncate text-sm font-semibold text-[#f4f3ee]">{stop.station_name}</div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-emerald-100/60">
                  <span className="font-mono">{stop.station_code}</span>
                  {overnight && <span className="rounded bg-emerald-500/20 px-1.5 text-emerald-200">Day {stop.journey_day}</span>}
                  {Number.isFinite(delta) && delta >= 0 && <span className="tabular-nums">+{Math.round(delta)} km</span>}
                  {current && <span className="rounded bg-amber-500 px-1.5 font-bold text-amber-950">CURRENT</span>}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}