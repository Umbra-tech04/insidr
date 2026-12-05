"use client";

import dynamic from "next/dynamic";

const PinMap = dynamic(() => import("./PinMap"), {
  ssr: false,
  loading: () => <div className="skel grid h-[200px] place-items-center border border-line text-mute">Loading the map…</div>,
});

type Props = {
  name: string;
  place: string;
  pin: { lat: number; lng: number } | null;
  heading: "h2" | "h3";
  className?: string;
};

/** Where the tour starts: the words, a small map with the spot pinned, and a button to open it on OpenStreetMap. */
export function MeetingPoint({ name, place, pin, heading: Heading, className = "" }: Props) {
  const href = pin
    ? `https://www.openstreetmap.org/?mlat=${pin.lat}&mlon=${pin.lng}#map=17/${pin.lat}/${pin.lng}`
    : `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${name}, ${place}`)}`;
  return (
    <section aria-label="Meeting point" className={`grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] ${className}`}>
      <div className="grid content-start justify-items-start gap-3">
        <div>
          <Heading className="text-xs font-bold tracking-wide text-soft uppercase">Meeting point</Heading>
          <p className="text-lg font-bold">{name}</p>
          <p className="text-sm text-soft">{place}</p>
        </div>
        <a className="btn-line px-3.5 py-2 text-sm" href={href} target="_blank" rel="noopener noreferrer">
          Open in maps<span className="sr-only"> (OpenStreetMap, opens in a new tab)</span>
        </a>
      </div>
      {pin ? <PinMap lat={pin.lat} lng={pin.lng} name={name} /> : <p className="text-sm text-soft">No route is drawn, so there is no pin yet.</p>}
    </section>
  );
}
