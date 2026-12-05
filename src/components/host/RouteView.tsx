"use client";

import dynamic from "next/dynamic";

const RouteMap = dynamic(() => import("./RouteMap"), {
  ssr: false,
  loading: () => <div className="skel grid h-[360px] place-items-center border border-line text-mute">Loading the map…</div>,
});

/** The saved route of a tour, read-only. */
export function RouteView({ center, stops }: { center: [number, number]; stops: { id: string; lat: number; lng: number; name: string }[] }) {
  return <RouteMap center={center} stops={stops.map((s) => ({ ...s, key: s.id }))} />;
}
