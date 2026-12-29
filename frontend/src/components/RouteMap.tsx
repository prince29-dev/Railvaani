"use client";

import { useCallback, useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export interface RouteStop {
  sequence: number;
  station_code: string;
  station_name: string;
  arrival_time: string | null;
  departure_time: string | null;
  journey_day: number;
  lat: number | null;
  lon: number | null;
  state?: string | null;
}

export interface LiveBadgeInfo {
  trainNumber?: string;
  delayMinutes?: number;
  currentStation?: string;
  currentStationCode?: string;
  nextHalt?: string;
  isLive?: boolean;
}

interface RouteMapProps {
  stops: RouteStop[];
  trainLabel?: string;
  liveInfo?: LiveBadgeInfo | null;
}

type Located = RouteStop & { lat: number; lon: number };

// India's bounding box drops missing (0, 0) coordinates
const located = (stops: RouteStop[]) =>
  stops.filter((s): s is Located =>
    typeof s.lat === "number" && typeof s.lon === "number" && s.lat >= 6 && s.lat <= 38 && s.lon >= 68 && s.lon <= 98);

const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const delayText = (min?: number) => (typeof min !== "number" ? "Delay n/a" : min > 0 ? `+${min}m delay` : "On time");

export default function RouteMap({ stops, trainLabel, liveInfo }: RouteMapProps) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const stopsRef = useRef(stops);

  const recenter = useCallback(() => {
    const points = located(stopsRef.current).map((s): [number, number] => [s.lat, s.lon]);
    if (!mapRef.current || !points.length) return;
    mapRef.current.fitBounds(L.latLngBounds(points), { paddingTopLeft: [40, 64], paddingBottomRight: [40, 48], maxZoom: 11 });
  }, []);

  useEffect(() => {
    if (!boxRef.current) return;
    const map = L.map(boxRef.current, { center: [22.5, 79], zoom: 4, zoomControl: false });
    L.control.zoom({ position: "bottomright" }).addTo(map);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);
    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(boxRef.current);
    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    layer.clearLayers();
    const valid = located(stops);
    if (!valid.length) return;
    const line = valid.map((s): [number, number] => [s.lat, s.lon]);
    L.polyline(line, { color: "#02130e", weight: 9, opacity: 0.85 }).addTo(layer);
    L.polyline(line, { color: "#10b981", weight: 7, opacity: 0.28 }).addTo(layer);
    L.polyline(line, { color: "#10b981", weight: 3, dashArray: "10 6" }).addTo(layer);

    valid.forEach((s, i) => {
      const start = i === 0;
      const end = i === valid.length - 1;
      const marker = L.circleMarker([s.lat, s.lon], {
        radius: start || end ? 8 : 3,
        color: start ? "#10b981" : end ? "#f59e0b" : "#02130e",
        weight: start || end ? 4 : 1,
        fillColor: start || end ? "#02130e" : "#f4f3ee",
        fillOpacity: 1,
      });
      marker.bindPopup(
        `<strong>${esc(s.station_name)} (${esc(s.station_code)})</strong><br/>Day ${esc(s.journey_day)} · Arr ${esc(s.arrival_time || "Origin")} · Dep ${esc(s.departure_time || "End")}<br/><a href="https://www.google.com/maps?q=${s.lat},${s.lon}" target="_blank" rel="noreferrer">Open in Google Maps</a>`
      );
      if (start || end) {
        marker.bindTooltip(esc(end ? `⚑ ${s.station_code}` : s.station_code), {
          permanent: true, direction: "right", offset: [10, 0], className: "rail-map-label",
        });
      }
      marker.addTo(layer);
    });

    const code = liveInfo?.currentStationCode?.toUpperCase();
    const here = valid.find((s) => s.station_code.toUpperCase() === code);
    if (here) {
      const icon = L.divIcon({ className: "", html: '<div class="rail-live-dot"></div>', iconSize: [14, 14], iconAnchor: [7, 7] });
      L.marker([here.lat, here.lon], { icon, zIndexOffset: 1000 })
        .bindPopup(
          `<strong style="color:#047857">${liveInfo?.isLive ? "LIVE" : "Last reported"} · ${esc(liveInfo?.trainNumber)}</strong><br/>${esc(here.station_name)} (${esc(here.station_code)})<br/><span style="background:#fef3c7;color:#78350f;padding:1px 6px;border-radius:4px">${delayText(liveInfo?.delayMinutes)}</span>`,
          { autoPan: false }
        )
        .addTo(layer)
        .openPopup();
    }
  }, [stops, liveInfo]);

  // refit only for a new route, so live updates don't undo the user's zoom
  useEffect(() => {
    stopsRef.current = stops;
    recenter();
  }, [stops, recenter]);

  return (
    <div className="relative isolate h-full w-full overflow-hidden rounded-xl border border-emerald-500/20 bg-[#041612]">
      <div ref={boxRef} aria-label={trainLabel ? `Route map for ${trainLabel}` : "Route map"} className="h-full w-full" />
      {stops.length === 0 ? (
        <div className="absolute inset-0 z-[500] grid place-items-center bg-[#041612] p-6 text-center text-sm text-emerald-100/70">
          No train selected yet. Tap a train card to draw its route.
        </div>
      ) : (
        <div className="absolute left-2 top-2 z-[500] flex max-w-[calc(100%-1rem)] items-center gap-2 rounded-full border border-emerald-500/40 bg-[#041612]/95 py-1 pl-3 pr-1 text-[11px] text-[#f4f3ee]">
          <span className="truncate">{stops.length} stops</span>
          <span className={`font-bold ${liveInfo?.isLive ? "text-emerald-400" : "text-amber-400"}`}>{liveInfo?.isLive ? "LIVE" : "SCHEDULE"}</span>
          <button type="button" onClick={recenter} className="rounded-full bg-emerald-500 px-2.5 py-1 font-bold text-emerald-950">Re-center</button>
        </div>
      )}
      {liveInfo?.isLive && (
        <div className="pointer-events-none absolute bottom-2 left-2 z-[500] max-w-[75%] truncate rounded-lg bg-[#041612]/95 px-2.5 py-1 text-[11px] text-[#f4f3ee]">
          {delayText(liveInfo.delayMinutes)}
          {liveInfo.nextHalt && ` · Next: ${liveInfo.nextHalt}`}
        </div>
      )}
    </div>
  );
}