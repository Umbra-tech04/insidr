"use client";

// Loaded only in the browser (next/dynamic, ssr: false): Leaflet reads window when imported.
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useState } from "react";
import { MapContainer, Marker, Polyline, TileLayer, useMap, useMapEvents } from "react-leaflet";

type Props = {
  center: [number, number];
  stops: { key: number | string; lat: number; lng: number; name?: string }[];
  /** Set in the editor: a click on the map adds a stop there. */
  onAdd?: (lat: number, lng: number) => void;
};

// Numbered square markers: Leaflet's default PNG icon breaks under bundlers, and squares match the design.
const icon = (n: number) =>
  L.divIcon({
    className: "",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `<span style="display:grid;place-items:center;width:28px;height:28px;background:var(--amber);color:var(--onamber);border:2px solid var(--fg);font:800 13px/1 var(--font-body)">${n}</span>`,
  });

function Clicks({ onAdd }: { onAdd: NonNullable<Props["onAdd"]> }) {
  useMapEvents({ click: (e) => onAdd(e.latlng.lat, e.latlng.lng) });
  return null;
}

/** The wheel zooms only after the map is clicked or focused, so scrolling the page never gets caught by it. */
export function WheelWhenActive() {
  const map = useMap();
  useEffect(() => {
    const el = map.getContainer();
    const on = () => map.scrollWheelZoom.enable();
    const off = () => map.scrollWheelZoom.disable();
    el.addEventListener("pointerdown", on);
    el.addEventListener("focus", on);
    el.addEventListener("blur", off);
    el.addEventListener("pointerleave", off);
    return () => {
      el.removeEventListener("pointerdown", on);
      el.removeEventListener("focus", on);
      el.removeEventListener("blur", off);
      el.removeEventListener("pointerleave", off);
    };
  }, [map]);
  return null;
}

function Fit({ center, stops, full }: { center: [number, number]; stops: Props["stops"]; full: boolean }) {
  const map = useMap();
  const fit = stops.length > 1 ? stops.map((s) => `${s.lat},${s.lng}`).join(";") : null;
  useEffect(() => {
    if (fit) map.fitBounds(fit.split(";").map((p) => p.split(",").map(Number) as [number, number]), { padding: [32, 32] });
    else map.setView(center, 14);
    // Fit once per place or route shape; stops added later in the editor should not move the map under the pointer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, center[0], center[1]]);
  useEffect(() => {
    map.invalidateSize();
  }, [map, full]);
  return null;
}

export default function RouteMap({ center, stops, onAdd }: Props) {
  const [full, setFull] = useState(false);
  useEffect(() => {
    if (!full) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    document.addEventListener("keydown", close);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", close);
      document.body.style.overflow = "";
    };
  }, [full]);

  return (
    <div
      className={full ? "fixed inset-0 isolate z-50 bg-bg p-3" : "relative isolate h-[360px]"}
      role={full ? "dialog" : undefined}
      aria-modal={full || undefined}
      aria-label={full ? "Route map, full screen" : undefined}
    >
      <MapContainer center={center} zoom={14} className="h-full w-full border border-line" scrollWheelZoom={false}>
        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
        <Fit center={center} stops={stops} full={full} />
        <WheelWhenActive />
        {onAdd && <Clicks onAdd={onAdd} />}
        {stops.length > 1 && (
          <Polyline positions={stops.map((s) => [s.lat, s.lng])} pathOptions={{ className: "stroke-amber", weight: 4 }} />
        )}
        {stops.map((s, i) => (
          <Marker key={s.key} position={[s.lat, s.lng]} icon={icon(i + 1)} keyboard={false} title={s.name} />
        ))}
      </MapContainer>
      <button
        type="button"
        className={`btn-line absolute z-[1000] px-3 py-2 text-sm ${full ? "top-6 right-6" : "top-3 right-3"}`}
        onClick={() => setFull(!full)}
      >
        {full ? "Close full screen" : "Full screen"}
      </button>
    </div>
  );
}
