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

interface RouteMapProps {
  stops: RouteStop[];
  trainLabel?: string;
}

export default function RouteMap({ stops, trainLabel }: RouteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [24.5854, 73.7125], // Udaipur default center
      zoom: 5,
      zoomControl: true,
    });

    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
      {
        attribution: "&copy; OpenStreetMap &copy; CARTO",
        maxZoom: 18,
      }
    ).addTo(map);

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
    const valid = stops.filter(
      (s): s is RouteStop & { lat: number; lon: number } =>
        typeof s.lat === "number" && typeof s.lon === "number"
    );
    if (valid.length === 0) return;

    const latLngs: [number, number][] = valid.map((s) => [s.lat, s.lon]);

    // Glowing rail path
    L.polyline(latLngs, {
      color: "#10b981",
      weight: 3.5,
      opacity: 0.9,
    }).addTo(layer);

    valid.forEach((s, idx) => {
      const isEdge = idx === 0 || idx === valid.length - 1;
      const color = idx === 0 ? "#10b981" : idx === valid.length - 1 ? "#f59e0b" : "#94a3b8";

      const marker = L.circleMarker([s.lat, s.lon], {
        radius: isEdge ? 7 : 3.5,
        color,
        fillColor: color,
        fillOpacity: 1,
        weight: isEdge ? 2 : 1,
      });

      const gmapsUrl = `https://www.google.com/maps?q=${s.lat},${s.lon}`;
      marker.bindPopup(
        `<div style="font-family:sans-serif;font-size:12px;line-height:1.4">
          <strong>${s.station_name} (${s.station_code})</strong><br/>
          Day ${s.journey_day} · Arr: ${s.arrival_time || "Origin"} · Dep: ${s.departure_time || "End"}<br/>
          <a href="${gmapsUrl}" target="_blank" rel="noreferrer" style="color:#059669;text-decoration:underline">
            Open in Google Maps
          </a>
        </div>`
      );
      marker.addTo(layer);
    });

    map.fitBounds(L.latLngBounds(latLngs), { padding: [36, 36] });
  }, [stops, trainLabel]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
      <div ref={containerRef} className="h-full w-full" />
      <div className="pointer-events-none absolute top-3 left-3 z-[400] rounded-lg border border-zinc-700/80 bg-zinc-950/85 px-3 py-1.5 text-xs text-zinc-200 backdrop-blur">
        {trainLabel ? (
          <span className="font-mono text-emerald-400">{trainLabel}</span>
        ) : (
          <span className="text-zinc-400">Ask RailVaani to plot a route</span>
        )}
        <span className="ml-2 text-zinc-500">· Scheduled Route</span>
      </div>
    </div>
  );
}