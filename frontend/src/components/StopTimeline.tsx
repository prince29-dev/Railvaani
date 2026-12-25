"use client";

import type { RouteStop } from "./RouteMap";

interface StopTimelineProps {
  stops: RouteStop[];
}

export default function StopTimeline({ stops }: StopTimelineProps) {
  if (stops.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center text-sm text-zinc-500">
        Select a train card or ask by voice to inspect its ordered stops and timings.
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-4 py-3">
      <div className="relative space-y-2 border-l border-zinc-800 pl-4">
        {stops.map((stop, idx) => {
          const isStart = idx === 0;
          const isEnd = idx === stops.length - 1;
          return (
            <div key={`${stop.station_code}-${stop.sequence}`} className="relative flex items-start justify-between gap-2 py-1">
              <span
                className={`absolute -left-[21px] top-2.5 h-2.5 w-2.5 rounded-full border-2 border-zinc-950 ${
                  isStart ? "bg-emerald-400" : isEnd ? "bg-amber-400" : "bg-zinc-600"
                }`}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-medium text-zinc-100">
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
              <div className="shrink-0 text-right font-mono text-[11px] text-zinc-300">
                <div>{stop.arrival_time || "START"}</div>
                <div className="text-zinc-500">{stop.departure_time || "END"}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}