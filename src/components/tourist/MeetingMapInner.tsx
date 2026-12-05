"use client";

// Loaded only in the browser (next/dynamic, ssr: false): Leaflet reads window when imported.
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, Tooltip, useMap } from "react-leaflet";

// A square pin in the site's colours: Leaflet's default PNG icon breaks under bundlers.
const pin = L.divIcon({
  className: "",
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  html: `<span style="display:block;width:22px;height:22px;background:var(--amber);border:3px solid var(--fg)"></span>`,
});

/** The wheel zooms only after the map is clicked, so scrolling the page never gets caught by it. */
function WheelAfterClick() {
  const map = useMap();
  useEffect(() => {
    const el = map.getContainer();
    const on = () => map.scrollWheelZoom.enable();
    const off = () => map.scrollWheelZoom.disable();
    el.addEventListener("pointerdown", on);
    el.addEventListener("pointerleave", off);
    return () => {
      el.removeEventListener("pointerdown", on);
      el.removeEventListener("pointerleave", off);
    };
  }, [map]);
  return null;
}

export default function MeetingMapInner({ lat, lng, name }: { lat: number; lng: number; name: string }) {
  return (
    <MapContainer center={[lat, lng]} zoom={16} scrollWheelZoom={false} className="h-full w-full">
      <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
      <WheelAfterClick />
      <Marker position={[lat, lng]} icon={pin} keyboard={false} title={name}>
        <Tooltip permanent direction="top" offset={[0, -12]}>
          {name}
        </Tooltip>
      </Marker>
    </MapContainer>
  );
}
