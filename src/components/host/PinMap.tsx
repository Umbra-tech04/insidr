"use client";

// Loaded only in the browser (next/dynamic, ssr: false): Leaflet reads window when imported.
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, Tooltip } from "react-leaflet";
import { WheelWhenActive } from "./RouteMap";

const icon = L.divIcon({
  className: "",
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  html: `<span style="display:block;width:22px;height:22px;background:var(--amber);border:3px solid var(--fg)"></span>`,
});

/** One place on a small map, its name always shown above the pin. */
export default function PinMap({ lat, lng, name }: { lat: number; lng: number; name: string }) {
  return (
    <div className="relative isolate h-[200px]">
      <MapContainer center={[lat, lng]} zoom={16} className="h-full w-full border border-line" scrollWheelZoom={false}>
        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
        <WheelWhenActive />
        <Marker position={[lat, lng]} icon={icon} keyboard={false} alt={name}>
          <Tooltip
            permanent
            direction="top"
            offset={[0, -12]}
            className="w-max! max-w-44! rounded-none! border-line! bg-panel! px-2! py-1! text-center font-bold whitespace-normal! text-fg! shadow-none! before:border-t-line!"
          >
            {name}
          </Tooltip>
        </Marker>
      </MapContainer>
    </div>
  );
}
