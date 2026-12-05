"use client";

import dynamic from "next/dynamic";

const Inner = dynamic(() => import("./MeetingMapInner"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-soft">Loading the map…</div>,
});

/** A small map with one pin at the meeting point. Render it only for a confirmed booking. */
export function MeetingMap({ lat, lng, name }: { lat: number; lng: number; name: string }) {
  return (
    <div className="relative isolate h-[200px] border border-line bg-card" role="region" aria-label={`Map of the meeting point: ${name}`}>
      <Inner lat={lat} lng={lng} name={name} />
    </div>
  );
}
