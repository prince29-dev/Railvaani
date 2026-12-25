"use client";

import { useEffect, useRef } from "react";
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

export default function RouteMap({ stops, trainLabel, liveInfo }: RouteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [24.5854, 73.7125],
      zoom: 5,
      zoomControl: false,
    });

    L.control.zoom({ position: "bottomright" }).addTo(map);

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);

    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    // Filter strictly to India's bounding box to drop missing (0, 0) Null Island coords
    const valid = stops.filter(
      (s): s is RouteStop & { lat: number; lon: number } =>
        typeof s.lat === "number" &&
        typeof s.lon === "number" &&
        s.lat >= 6 &&
        s.lat <= 38 &&
        s.lon >= 68 &&
        s.lon <= 98
    );
    if (valid.length === 0) return;

    const latLngs: [number, number][] = valid.map((s) => [s.lat, s.lon]);

    // Outer neon halo + crisp inner rail line
    L.polyline(latLngs, {
      color: "#10b981",
      weight: 10,
      opacity: 0.2,
      lineCap: "round",
    }).addTo(layer);

    L.polyline(latLngs, {
      color: "#34d399",
      weight: 3,
      opacity: 0.95,
      lineCap: "round",
    }).addTo(layer);

    const step = valid.length > 20 ? Math.ceil(valid.length / 10) : 1;
    const midIdx = Math.floor(valid.length / 2);

    valid.forEach((s, idx) => {
      const isStart = idx === 0;
      const isEnd = idx === valid.length - 1;
      const isMid = idx === midIdx && valid.length > 3;
      if (!isStart && !isEnd && !isMid && idx % step !== 0) return;

      const color = isStart ? "#10b981" : isEnd ? "#f59e0b" : "#e4e4e7";
      const marker = L.circleMarker([s.lat, s.lon], {
        radius: isStart || isEnd ? 6.5 : 3.2,
        color: "#060a0d",
        fillColor: color,
        fillOpacity: 1,
        weight: isStart || isEnd ? 2 : 1,
      });

      const gmapsUrl = `https://www.google.com/maps?q=${s.lat},${s.lon}`;
      marker.bindPopup(
        `<div style="font-family:sans-serif;font-size:12px;line-height:1.45">
          <strong>${s.station_name} (${s.station_code})</strong><br/>
          Day ${s.journey_day} · Arr: ${s.arrival_time || "Origin"} · Dep: ${s.departure_time || "End"}<br/>
          <a href="${gmapsUrl}" target="_blank" rel="noreferrer" style="color:#059669;text-decoration:underline">
            Open in Google Maps
          </a>
        </div>`
      );

      // Permanent clean pill labels on start, midpoint, and destination
      if (isStart || isEnd || isMid) {
        marker.bindTooltip(s.station_code, {
          permanent: true,
          direction: "right",
          offset: [8, 0],
          className: "rail-map-label",
        });
      }

      marker.addTo(layer);
    });

    // Pulsing LIVE radar dot when RailRadar returns live location
    if (liveInfo?.currentStationCode) {
      const liveStop = valid.find(
        (s) => s.station_code.toUpperCase() === liveInfo.currentStationCode?.toUpperCase()
      );
      if (liveStop) {
        const pulseIcon = L.divIcon({
          className: "",
          html: `<div class="rail-live-dot"></div>`,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });
        L.marker([liveStop.lat, liveStop.lon], { icon: pulseIcon })
          .bindPopup(
            `<div style="font-family:sans-serif;font-size:12px">
              <strong style="color:#059669">LIVE · ${liveInfo.trainNumber}</strong><br/>
              Near: ${liveInfo.currentStation || liveStop.station_name}<br/>
              Delay: ${liveInfo.delayMinutes ?? 0} min
            </div>`
          )
          .addTo(layer);
      }
    }

    map.fitBounds(L.latLngBounds(latLngs), { padding: [44, 44] });
  }, [stops, trainLabel, liveInfo]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-emerald-500/20 bg-[#060a0d]">
      <div ref={containerRef} className="h-full w-full" />

      {liveInfo?.isLive && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-[#060a0d]/90 px-2.5 py-1 text-[11px] text-zinc-100 backdrop-blur">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
          <span className="font-mono font-semibold text-emerald-400">LIVE</span>
          <span
            className={
              liveInfo.delayMinutes && liveInfo.delayMinutes > 0
                ? "text-amber-400"
                : "text-emerald-300"
            }
          >
            {liveInfo.delayMinutes ? `+${liveInfo.delayMinutes}m delay` : "On time"}
          </span>
          {liveInfo.nextHalt && (
            <span className="text-zinc-400">· Next: {liveInfo.nextHalt}</span>
          )}
        </div>
      )}
    </div>
  );
}