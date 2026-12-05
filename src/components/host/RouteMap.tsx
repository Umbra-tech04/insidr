"use client";

// Loaded only in the browser (next/dynamic, ssr: false): Leaflet reads window when imported.
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, Polyline, TileLayer, useMap, useMapEvents } from "react-leaflet";

type Props = {
  center: [number, number];
  stops: { key: number; lat: number; lng: number }[];
  onAdd: (lat: number, lng: number) => void;
};

// Numbered square markers: Leaflet's default PNG icon breaks under bundlers, and squares match the design.
const icon = (n: number) =>
  L.divIcon({
    className: "",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `<span style="display:grid;place-items:center;width:28px;height:28px;background:var(--amber);color:var(--onamber);border:2px solid var(--fg);font:800 13px/1 var(--font-body)">${n}</span>`,
  });

function Clicks({ onAdd }: { onAdd: Props["onAdd"] }) {
  useMapEvents({ click: (e) => onAdd(e.latlng.lat, e.latlng.lng) });
  return null;
}

function Recenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], 14);
  }, [map, lat, lng]);
  return null;
}

export default function RouteMap({ center, stops, onAdd }: Props) {
  return (
    <MapContainer center={center} zoom={14} className="h-[360px] w-full border border-line" scrollWheelZoom={false}>
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap contributors"
      />
      <Recenter lat={center[0]} lng={center[1]} />
      <Clicks onAdd={onAdd} />
      {stops.length > 1 && (
        <Polyline positions={stops.map((s) => [s.lat, s.lng])} pathOptions={{ className: "stroke-amber", weight: 4 }} />
      )}
      {stops.map((s, i) => (
        <Marker key={s.key} position={[s.lat, s.lng]} icon={icon(i + 1)} keyboard={false} />
      ))}
    </MapContainer>
  );
}
