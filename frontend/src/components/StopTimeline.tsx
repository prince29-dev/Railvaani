"use client";

import type { RouteStop } from "./RouteMap";

interface StopTimelineProps {
  stops: RouteStop[];
  activeStationCode?: string;
}

export default function StopTimeline({ stops, activeStationCode }: StopTimelineProps) {
  if (stops.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center text-sm text-zinc-500">
        Select a train card or ask by voice to inspect its ordered stops and timings.
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-4 py-3">
      <div className="relative space-y-2.5 border-l-2 border-emerald-500/30 pl-5">
        {stops.map((stop, idx) => {
          const isStart = idx === 0;
          const isEnd = idx === stops.length - 1;
          const isActive =
            !!activeStationCode &&
            stop.station_code.toUpperCase() === activeStationCode.toUpperCase();

          return (
            <div
              key={`${stop.station_code}-${stop.sequence}`}
              className={`relative flex items-start justify-between gap-2 rounded-lg px-2 py-1.5 transition ${
                isActive ? "bg-emerald-500/10 ring-1 ring-emerald-500/30" : ""
              }`}
            >
              <span
                className={`absolute -left-[27px] top-3 h-3 w-3 rounded-full border-2 border-[#090d10] ${
                  isStart || isActive
                    ? "bg-emerald-400 shadow-[0_0_10px_#34d399]"
                    : isEnd
                      ? "bg-amber-400 shadow-[0_0_8px_#fbbf24]"
                      : "bg-zinc-600"
                }`}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`truncate text-xs font-semibold ${
                      isStart || isActive ? "text-emerald-300" : "text-zinc-100"
                    }`}
                  >
                    {stop.station_name}
                  </span>
                  <span className="font-mono text-[10px] text-zinc-500">
                    {stop.station_code}
                  </span>
                </div>
                <div className="text-[11px] text-zinc-500">
                  Day {stop.journey_day}
                  {stop.state ? ` · ${stop.state}` : ""}
                </div>
              </div>

              <div className="shrink-0 text-right font-mono text-[11px]">
                <div className="text-zinc-200">
                  {isStart ? (
                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                      START
                    </span>
                  ) : (
                    stop.arrival_time || "—"
                  )}
                </div>
                <div className="mt-0.5 text-zinc-500">
                  {isEnd ? (
                    <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-400">
                      END
                    </span>
                  ) : (
                    stop.departure_time || "—"
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}